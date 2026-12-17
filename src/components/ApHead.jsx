import React from 'react';

/* The identity block that opens every page: centred avatar, name, contact
   lines and a rule-bounded link strip. Shared so Home, Publications and
   Work & Projects use one header rather than three copies that drift apart.
   Only external links live here — the masthead already carries the site's
   own routes, and repeating them reads as clutter. `sub` adds a
   page-specific summary line beneath. */
export default function ApHead({ sub, sidebar = false }) {
  const Name = sidebar ? 'h2' : 'h1';
  return (
    <header className={`ap-page-head${sidebar ? ' profile-rail' : ''}`}>
      <img
        src="/images/jornbowrl_circle3.jpg"
        alt="Jian Wang"
        width="152"
        height="152"
        className="ap-page-avatar"
        onError={(e) => { e.currentTarget.src = '/images/headshot-ai.png'; e.currentTarget.onerror = null; }}
      />
      <Name className="ap-page-name">Jian Wang <small className="profile-pronouns">(He/Him/His)</small><span>王剑</span></Name>
      {sidebar && <p className="profile-degree">PhD · Computer Science</p>}
      <p className="ap-page-meta">
        NTU Singapore · alumnus
      </p>
      <nav className="ap-page-links" aria-label="Profile links">
        <a href="mailto:jian004@e.ntu.edu.sg">Email</a>
        <a href="https://scholar.google.com/citations?hl=en&user=GAe_mJUAAAAJ" target="_blank" rel="noreferrer">Google Scholar</a>
        <a href="https://orcid.org/0000-0002-0393-3709" target="_blank" rel="me noreferrer">ORCID</a>
        <a href="https://dblp.org/pid/39/449-67.html" target="_blank" rel="me noreferrer">DBLP</a>
        <a href="https://github.com/jianwang-ntu" target="_blank" rel="noreferrer">GitHub</a>
        <a href="https://twitter.com/jornbowrl" target="_blank" rel="noreferrer">Twitter</a>
        <a href="/data/Jian_Wang_CV_Academic_202610.pdf" target="_blank" rel="noreferrer">CV</a>
      </nav>
      {sub && <p className="ap-page-sub">{sub}</p>}
    </header>
  );
}
