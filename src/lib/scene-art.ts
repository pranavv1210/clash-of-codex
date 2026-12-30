import coreDistrict from "../../docs/screenshots/phase2/iteration-2/close-1440.png";
import interfaceDistrict from "../../docs/screenshots/phase2/iteration-2/mid-1440.png";
import dataDistrict from "../../docs/screenshots/phase2b-fix/after/high/waterfall-1440.png";
import qualityDistrict from "../../docs/screenshots/phase2/iteration-2/night-1440.png";

export type RepositoryArtworkInput = {
  id: number;
  owner: string;
  name: string;
  description?: string | null;
  language?: string | null;
  private?: boolean;
};

const sceneImages: Record<string, string> = {
  "district-core": coreDistrict.src,
  "district-interface": interfaceDistrict.src,
  "district-data": dataDistrict.src,
  "district-quality": qualityDistrict.src,
  intelligence: dataDistrict.src,
};

export function sceneArtUrl(scene: string): string {
  if (sceneImages[scene]) return sceneImages[scene];
  if (scene === "alliance-hall" || scene === "github-alliance") return "/stitch/kingdom-alliance.webp";
  return "/stitch/kingdom-hero.webp";
}

export function repositorySceneKey(repo: RepositoryArtworkInput): string {
  const content = (repo.name + " " + (repo.language || "") + " " + (repo.description || "")).toLowerCase();
  if (/test|spec|quality|qa|jest|vitest|playwright/.test(content)) return "quality";
  if (/data|database|sql|supabase|postgres|mongo|etl|analytics|python|ai|ml|model|neural|llm|vision|nlp/.test(content)) return "data";
  if (/ui|front.?end|web|react|next|design|css|mobile|flutter|dart/.test(content)) return "interface";
  return "core";
}

export function repositorySceneStyle(repo: RepositoryArtworkInput) {
  const scene = "district-" + repositorySceneKey(repo);
  return {
    backgroundImage: 'linear-gradient(180deg,rgba(19,37,54,.03),rgba(18,38,48,.24) 48%,rgba(20,43,38,.7)),url("' + sceneArtUrl(scene) + '")',
    backgroundPosition: "center",
    backgroundSize: "cover",
    backgroundRepeat: "no-repeat",
  };
}
