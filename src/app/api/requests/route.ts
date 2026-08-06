import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import {
  getAllRequests,
  getUserRequests,
  createAccessRequest,
  updateRequestStatus,
  RequestCategory,
} from '@/lib/gcp-store';

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyJWT(token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    if (user.role === 'ADMIN') {
      return NextResponse.json({ requests: getAllRequests() });
    } else {
      return NextResponse.json({ requests: getUserRequests(user.email) });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch requests' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyJWT(token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { category, requestTarget, justification } = await request.json();

    const ALLOWED_CATEGORIES: RequestCategory[] = ['ROLE', 'SERVICE', 'PROJECT'];
    if (!category || !ALLOWED_CATEGORIES.includes(category as RequestCategory)) {
      return NextResponse.json({ error: 'Invalid or missing category' }, { status: 400 });
    }

    if (!requestTarget || typeof requestTarget !== 'string' || requestTarget.includes('..')) {
      return NextResponse.json({ error: 'Invalid requestTarget' }, { status: 400 });
    }

    if (!justification || typeof justification !== 'string') {
      return NextResponse.json({ error: 'Missing justification' }, { status: 400 });
    }

    const newRequest = createAccessRequest(
      user.email,
      user.name,
      category as RequestCategory,
      requestTarget.trim(),
      justification
    );

    return NextResponse.json({ success: true, request: newRequest });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create request' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyJWT(token);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Admin only' }, { status: 403 });
    }

    const { requestId, status } = await request.json();

    const ALLOWED_STATUSES: RequestStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];
    if (!requestId || !status || !ALLOWED_STATUSES.includes(status as RequestStatus)) {
      return NextResponse.json({ error: 'Invalid or missing requestId/status' }, { status: 400 });
    }

    const updated = updateRequestStatus(requestId, status);
    if (!updated) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    // If status === 'APPROVED', execute live GCP setIamPolicy mutation
    if (status === 'APPROVED') {
      const gcpToken = process.env.GCP_ACCESS_TOKEN;

      if (gcpToken) {
        try {
          let targetProjects: string[] = [];
          let targetRole = 'roles/viewer';

          if (updated.category === 'SERVICE') {
            // SERVICE requests do not mutate GCP IAM roles
            targetProjects = [];
          } else if (updated.category === 'PROJECT') {
            targetProjects = [updated.requestTarget];
            targetRole = 'roles/viewer';
          } else if (updated.category === 'ROLE') {
            targetRole = updated.requestTarget;
            if (updated.projectId) {
              targetProjects = [updated.projectId];
            } else {
              targetProjects = ['my-project-82180212'];
            }
          }

          const formattedMember = updated.userEmail.includes('gserviceaccount.com')
            ? `serviceAccount:${updated.userEmail}`
            : `user:${updated.userEmail}`;

          // Mutate GCP IAM Policy for each target project live via REST API
          for (const projId of targetProjects) {
            const safeProjId = encodeURIComponent(projId);
            const getRes = await fetch(`https://cloudresourcemanager.googleapis.com/v1/projects/${safeProjId}:getIamPolicy`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${gcpToken}`,
                'Content-Type': 'application/json',
              },
              cache: 'no-store',
            });

            const policyData = await getRes.json();

            if (getRes.ok && policyData.bindings) {
              let bindings = policyData.bindings;
              let roleBinding = bindings.find((b: any) => b.role === targetRole);

              if (roleBinding) {
                if (!roleBinding.members.includes(formattedMember)) {
                  roleBinding.members.push(formattedMember);
                }
              } else {
                bindings.push({
                  role: targetRole,
                  members: [formattedMember],
                });
              }

              const setRes = await fetch(`https://cloudresourcemanager.googleapis.com/v1/projects/${safeProjId}:setIamPolicy`, {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${gcpToken}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  policy: {
                    version: policyData.version || 1,
                    etag: policyData.etag,
                    bindings: bindings,
                  },
                }),
                cache: 'no-store',
              });

              const setResult = await setRes.json();
              if (setRes.ok) {
                console.log(`Live GCP setIamPolicy APPROVED mutation success on ${projId}:`, setResult.etag);
              } else {
                console.error(`Live GCP setIamPolicy APPROVED mutation failed on ${projId}:`, setResult);
              }
            }
          }
        } catch (err) {
          console.error('Error executing live GCP setIamPolicy on approval:', err);
        }
      }
    }

    return NextResponse.json({ success: true, request: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update request status' }, { status: 500 });
  }
}
