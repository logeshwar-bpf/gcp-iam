# GCP IAM & Cloud Access Portal

A Google Cloud Platform (GCP) Identity and Access Management (IAM) management tool for provisioning roles, reviewing project permissions, service account keys, and processing access requests.

## Overview
This system allows organization administrators and team members to manage GCP project access, request IAM roles (Viewer, Editor, Owner, Custom Roles), review user access, and handle OAuth/Google auth integration cleanly.

## Key Features
- **GCP Project & Role Management:** View, request, and manage GCP roles across organization projects.
- **Access Requests Portal:** Submit access requests with expiration timelines and justifications.
- **Admin Access Portal:** Role assignment review and approval dashboard.
- **Google OAuth Integration:** Authenticate with Google Workspace accounts to manage cloud access.

## Tech Stack
- **Framework:** Next.js (App Router) / React 19
- **Language:** TypeScript
- **Styling:** Tailwind CSS / CSS Modules

## Getting Started

### Prerequisites
- Node.js 18+
- npm / yarn / pnpm

### Running Locally
```bash
# Install dependencies
npm install

# Run dev server
npm run dev
```

Navigate to `http://localhost:3000` to start using the GCP IAM portal.
