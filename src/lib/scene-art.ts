export type RepositoryArtworkInput = { id:number; owner:string; name:string; description?:string|null; language?:string|null; private?:boolean };
export function sceneArtUrl(scene:string):string { return "/api/scene-art/" + encodeURIComponent(scene); }
export function repositorySceneUrl(repo:RepositoryArtworkInput):string {
  const query=new URLSearchParams({id:String(repo.id),owner:repo.owner,name:repo.name,description:repo.description||"",language:repo.language||"",visibility:repo.private?"private":"public"});
  return sceneArtUrl("repository")+"?"+query.toString();
}