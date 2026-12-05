export const workspacePaths={overview:'/app',offers:'/app/nabidky',newOffer:'/app/nova'} as const;
export const publicOfferExamplePath='/ukazka-nabidky';
export type WorkspaceView=keyof typeof workspacePaths;
export const workspaceOffersKey=['workspace-offers'] as const;
