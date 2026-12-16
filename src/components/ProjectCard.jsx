import Arrow from './Arrow.jsx';

export default function ProjectCard({ project }) {
  const content = <><div className="project-top"><span>{project.id}</span></div><div className="project-copy"><p className="project-type">{project.type}</p><h3>{project.title}</h3><p>{project.description}</p></div><div className="project-action">Ver projeto <Arrow /></div></>;
  return <a className={`tile project-card project-card--${project.kind}`} href={project.href} target="_blank" rel="noreferrer">{content}</a>;
}
