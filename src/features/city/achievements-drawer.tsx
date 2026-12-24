"use client";

import { Award, Castle, CheckCircle2, GitPullRequest, ShieldCheck, Sparkles, Users, X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  repositoryName: string;
  fileCount: number;
  directoryCount: number;
  missionCount: number;
  completedMissions: number;
  configuredAgents: number;
  totalAgents: number;
  successfulChecks: number;
  connectedProviders: number;
};

export default function AchievementsDrawer(props: Props) {
  const achievements = [
    { title: "A Kingdom Takes Shape", detail: "Index your first repository world.", unlocked: props.fileCount > 0, value: props.fileCount.toLocaleString() + " files indexed", icon: Castle },
    { title: "First Royal Order", detail: "Create your first persisted mission.", unlocked: props.missionCount > 0, value: props.missionCount + " missions recorded", icon: Sparkles },
    { title: "Mission Accomplished", detail: "Merge a mission pull request.", unlocked: props.completedMissions > 0, value: props.completedMissions + " completed missions", icon: GitPullRequest },
    { title: "Assemble the Workforce", detail: "Configure at least one AI worker with a provider and model.", unlocked: props.configuredAgents > 0, value: props.configuredAgents + " / " + props.totalAgents + " workers ready", icon: Users },
    { title: "Guardian of Quality", detail: "Record a successful GitHub Actions run.", unlocked: props.successfulChecks > 0, value: props.successfulChecks + " successful runs in current feed", icon: ShieldCheck },
    { title: "Open the Resource Vault", detail: "Connect an AI provider credential.", unlocked: props.connectedProviders > 0, value: props.connectedProviders + " connected providers", icon: Award },
  ];
  const unlocked = achievements.filter((item) => item.unlocked).length;
  return (
    <aside className={"city-drawer city-drawer-achievements " + (props.open ? "is-open" : "")} aria-hidden={!props.open}>
      <div className="city-drawer-head">
        <div><span className="label">KINGDOM MILESTONES · VERIFIED ACTIVITY</span><h2>Hall of Achievements</h2></div>
        <button className="city-drawer-close" type="button" onClick={props.onClose} aria-label="Close achievements"><X size={16}/></button>
      </div>
      <section className="city-achievement-hero">
        <span><Award size={25}/></span>
        <div><strong>{unlocked} of {achievements.length} milestones unlocked</strong><small>{props.repositoryName} · {props.directoryCount} districts · {props.fileCount.toLocaleString()} indexed files</small></div>
      </section>
      <div className="city-achievement-grid">
        {achievements.map((item) => {
          const Icon = item.icon;
          return <article className={"city-achievement-card " + (item.unlocked ? "is-unlocked" : "is-locked")} key={item.title}>
            <span className="city-achievement-icon"><Icon size={23}/></span>
            <div><strong>{item.title}</strong><p>{item.detail}</p><small>{item.value}</small></div>
            <span className="city-achievement-state">{item.unlocked ? <><CheckCircle2 size={14}/> UNLOCKED</> : "LOCKED"}</span>
          </article>;
        })}
      </div>
      <p className="city-achievement-note">Milestones unlock only from recorded repository, mission, provider and GitHub Actions data. No XP, rewards or activity are fabricated.</p>
    </aside>
  );
}
