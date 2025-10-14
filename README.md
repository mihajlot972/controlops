This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## ControlOps UI - Workflow Designer

A visual workflow designer that allows you to create, connect, and deploy automation workflows using natural language rules.

### Features

- **Drag-and-Drop Interface**: Visual workspace for building workflows
- **Natural Language Rules**: Write automation rules in plain English
- **Workspace Structure Persistence**: Complete workspace layout saved with deployments
- **Dynamic Streams**: Auto-generate streams from actor connections
- **Real-time Validation**: Validate rules before deployment

### Workflow Deployment with Workspace Structure

When you click **"Deploy Rules"**, the system now captures and saves:

1. **Complete Node Layout**: All actors, streams, and rules with their exact positions
2. **Connections**: All edges between nodes
3. **Workspace Metadata**: Title, description, position, and size
4. **Natural Language Rules**: All rule text preserved for future reference

This workspace structure is saved in the workflow's `metadata.workspace_structure` field, allowing you to:
- Recreate the exact visual layout later
- Understand the workflow's design context
- Share workspace configurations
- Track changes to visual workflow design

### Workspace Structure Format

```typescript
metadata: {
  workspace_structure: {
    id: string,
    title: string,
    description: string,
    nodes: [...],    // All nodes with positions
    edges: [...],    // All connections
    layout: {...},   // Workspace window layout
    rules: [...]     // Natural language rules
  }
}
```

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
