"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Bolt, UserRound } from "lucide-react";
import { MeshDriftCanvas } from "./components/mesh-drift-canvas";
import "./landing.css";
import "./card-patterns.css";
import "./reference-adjustments.css";
import "./visual-engine.css";
import "./studio-tools.css";
import "./studio-footer.css";
import "./studio-showcase.css";

const asset = "/landing/assets";

const categories = [
  ["UNLIMITED", "Animated Shaders", `${asset}/mesh-drift.png`],
  ["UNLIMITED", "Animated ASCII", `${asset}/shimmer-variations/shimmer-02-remix.png`],
  ["UNLIMITED", "Animated 3D", `${asset}/rings-variations/rings-03-recolour.png`],
  ["UNLIMITED", "More Visuals", `${asset}/caustics-variations/caustics-04-remix.png`],
];

const presets: [string, string, string][] = [
  ["Mesh Drift", "48 free, high-impact animated shader presets", `${asset}/mesh-drift.png`],
  ["Shimmer Field", "32 smooth visual presets made for product and landing pages", `${asset}/shimmer-variations/shimmer-04-remix.png`],
  ["Liquid Caustics", "24 fluid light presets for interfaces that need depth", `${asset}/caustics-variations/caustics-05-recolour.png`],
  ["Aurora Rings", "18 dimensional loops with soft color and energy", `${asset}/rings-variations/rings-05-recolour.png`],
  ["Plasma Recolour", "36 color-rich scenes to set the mood in seconds", `${asset}/plasma-variations/plasma-05-recolour.png`],
  ["Plasma Remix", "20 experimental visuals, ready to make your own", `${asset}/plasma-remix/plasma-02-remix.png`],
];

const visualEngineTiles = [
  `${asset}/rings-variations/rings-01-recolour.png`,
  `${asset}/shimmer-variations/shimmer-01-recolour.png`,
  `${asset}/plasma-remix/plasma-03-remix.png`,
  `${asset}/rings-variations/rings-04-recolour.png`,
  `${asset}/caustics-variations/caustics-06-remix.png`,
  `${asset}/plasma-variations/plasma-02-recolour.png`,
  `${asset}/shimmer-variations/shimmer-06-remix.png`,
  `${asset}/plasma-remix/plasma-06-remix.png`,
  `${asset}/mesh-drift-variations/mesh-drift-04-remix.png`,
  `${asset}/caustics-variations/caustics-02-remix.png`,
  `${asset}/rings-variations/rings-06-recolour.png`,
  `${asset}/shimmer-variations/shimmer-04-remix.png`,
];

function Brand() {
  return <a className="brand" href="#top"><span className="brand-mark">S</span><span>Shader Studio.</span></a>;
}

function ExploreButton() {
  return <a href="#popular" className="explore-button"><Bolt size={15} fill="currentColor" />Explore Free</a>;
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return <header className="reference-header layout"><Brand /><nav><a href="#categories">Visuals</a><a href="#visual-engine">Visual Engine</a><a href="#studio">Shader Tool</a><a href="#popular">Presets</a><a href="#showcase">Explore</a></nav><div className="header-actions"><a href="#studio" className="login"><Bolt size={14} fill="currentColor" />Open Studio</a><ExploreButton /></div><button className={`menu-toggle${menuOpen ? " is-open" : ""}`} type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><span /><span /></button><div className={`mobile-menu${menuOpen ? " is-open" : ""}`} aria-hidden={!menuOpen}><nav><a href="#top" onClick={closeMenu}>Home</a><a href="#categories" onClick={closeMenu}>Visual Categories</a><a href="#visual-engine" onClick={closeMenu}>Visual Engine</a><a href="#popular" onClick={closeMenu}>Popular Presets</a><a href="#showcase" onClick={closeMenu}>Explore Visuals</a></nav><a href="#studio" className="mobile-studio" onClick={closeMenu}><Bolt size={15} fill="currentColor" />Open Studio</a></div></header>;
}

function Hero() {
  return <section id="top" className="hero layout"><MeshDriftCanvas /><div className="hero-content"><span className="kicker">Meet Shader Studio</span><h1>Design visuals that move,<br />engage, and convert.</h1><p>Free animated shaders, motion presets, and visual systems designed to make every interface feel more alive.</p><ExploreButton /></div></section>;
}

function CategoryGrid() {
  return <section id="categories" className="categories layout"><div className="category-grid">{categories.map(([count, title, image]) => <a href="#popular" className="category-card" key={title}><img src={image} alt="" /><span>{count}</span><strong>{title}</strong></a>)}</div></section>;
}

function PopularPresets() {
  return <section id="popular" className="popular layout"><div className="popular-title"><h2>Popular Presets</h2><a href="#popular">See all <ArrowRight size={18} /></a></div><div className="preset-grid">{presets.map(([name, description, image]) => <a href="#popular" className="preset-card" key={name}><div className="preset-image"><img src={image} alt="" /></div><div className="preset-label"><strong>{name}</strong><small>{description}</small></div></a>)}</div></section>;
}

function VisualEngine() {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const section = sectionRef.current;
        if (!section) return;
        const travel = Math.max(section.offsetHeight - window.innerHeight, 1);
        const next = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / travel));
        setProgress((current) => Math.abs(current - next) < 0.002 ? current : next);
      });
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  const zoomProgress = Math.min(1, Math.max(0, (progress - 0.12) / 0.55));
  const cardsOpacity = 1 - Math.min(1, Math.max(0, (zoomProgress - 0.68) / 0.18));
  const titleProgress = Math.min(1, Math.max(0, (zoomProgress - 0.73) / 0.19));

  return <section id="visual-engine" className="visual-engine" ref={sectionRef} style={{ "--engine-progress": progress, "--engine-zoom-progress": zoomProgress, "--engine-cards-opacity": cardsOpacity, "--engine-title-progress": titleProgress } as CSSProperties}><div className="visual-engine-stage"><div className="visual-engine-field" aria-hidden="true">{visualEngineTiles.map((image, index) => <img className={`visual-engine-tile tile-${index + 1}`} src={image} alt="" key={image} />)}</div><div className="visual-engine-copy"><h2>More than Shaders,<br />A complete Visual Engine,</h2></div></div></section>;
}

function StudioTools() {
  return <section id="studio" className="studio-tools layout"><article className="studio-tool-card tool-card-create"><img src={`${asset}/mesh-drift.png`} alt="" /><div className="studio-tool-shade" /><div className="studio-tool-content"><h2>Create a visual<br />that feels like yours.</h2><p>Build custom interactive visuals in real time, tuned to your palette, product, and point of view.</p><a href="#top" className="studio-tool-button create">Create Custom Shaders</a></div></article><article className="studio-tool-card tool-card-presets"><img src={`${asset}/shimmer-variations/shimmer-04-remix.png`} alt="" /><div className="studio-tool-shade" /><div className="studio-tool-content"><h2>Start with motion<br />made to move.</h2><p>Start with polished motion visuals made for interfaces, landing pages, and campaigns that need to move.</p><a href="#popular" className="studio-tool-button presets">Explore Presets</a></div></article></section>;
}

function StudioFooter() {
  const footerImages = [
    `${asset}/mesh-drift.png`,
    `${asset}/shimmer-variations/shimmer-02-remix.png`,
    `${asset}/plasma-remix/plasma-03-remix.png`,
    `${asset}/caustics-variations/caustics-02-remix.png`,
    `${asset}/rings-variations/rings-04-recolour.png`,
    `${asset}/shimmer-variations/shimmer-04-remix.png`,
    `${asset}/plasma-variations/plasma-02-recolour.png`,
    `${asset}/mesh-drift-variations/mesh-drift-04-remix.png`,
  ];

  return <footer className="studio-footer"><div className="studio-footer-inner layout"><div className="footer-intro"><Brand /><p>From custom shaders to animated visuals, everything you need to make your next interface feel alive.</p><small>Created by <a href="https://x.com/Simoncodingshit" target="_blank" rel="noreferrer">Simon Amable</a></small><small className="footer-inspired">Inspired by <a href="https://grainient.supply/" target="_blank" rel="noreferrer">Grainient</a> and <a href="https://shots.so/" target="_blank" rel="noreferrer">Shots.so</a>.</small></div><div className="footer-links"><div><strong>Shader Studio</strong><a href="#popular">Explore Presets</a><a href="#categories">Animated Shaders</a><a href="#categories">Animated ASCII</a><a href="#categories">Animated 3D</a><a href="#popular">Pricing</a></div><div><strong>Create</strong><a href="#top">Custom Shader Tool</a><a href="#popular">Preset Library</a></div><div><strong>Information</strong><a href="#top">Log in</a><a href="#popular">License</a><a href="#top">Frequently Asked Questions</a><a href="#top">Request a Visual</a><strong className="footer-legal-title">Legal</strong><a href="#top">Contact</a><a href="#top">Privacy Policy</a><a href="#top">License Agreement</a></div></div><div className="footer-bottom"><span>© Copyright Shader Studio 2026</span><div><a href="#top">Instagram</a><a href="#top">X.com (Twitter)</a><a href="#top">Threads</a></div></div><div className="footer-gallery" aria-hidden="true"><div className="footer-gallery-track">{[...footerImages, ...footerImages].map((image, index) => <img src={image} alt="" key={`${image}-${index}`} />)}</div></div></div></footer>;
}

function ShowcaseMarquee({ images, reverse = false }: { images: string[]; reverse?: boolean }) {
  const loop = [...images, ...images];
  return <div className={`showcase-marquee${reverse ? " reverse" : ""}`} aria-hidden="true"><div className="showcase-marquee-track">{loop.map((image, index) => <img src={image} alt="" key={`${image}-${index}`} />)}</div></div>;
}

function StudioShowcase() {
  const leftImages = [`${asset}/plasma-remix/plasma-03-remix.png`, `${asset}/shimmer-variations/shimmer-06-remix.png`, `${asset}/rings-variations/rings-04-recolour.png`];
  const rightImages = [`${asset}/plasma-variations/plasma-02-recolour.png`, `${asset}/mesh-drift-variations/mesh-drift-04-remix.png`, `${asset}/caustics-variations/caustics-06-remix.png`, `${asset}/shimmer-variations/shimmer-04-remix.png`];
  const stackImages = [`${asset}/plasma-remix/plasma-06-remix.png`, `${asset}/rings-variations/rings-05-recolour.png`, `${asset}/mesh-drift.png`, `${asset}/shimmer-variations/shimmer-04-remix.png`];

  return <section id="showcase" className="studio-showcase layout"><div className="showcase-top"><article className="showcase-card showcase-library"><div className="showcase-marquees"><ShowcaseMarquee images={leftImages} /><ShowcaseMarquee images={rightImages} reverse /></div><div className="showcase-tabs"><a href="#popular">Shader Presets</a><a href="#popular">Animated Visuals</a><a href="#popular">Visual Systems</a></div><div className="showcase-copy"><h3>Visuals with character</h3><p>Bold, flexible, and made to move. Browse a growing library of visual systems for product, web, and brand.</p></div></article><article className="showcase-card showcase-stack-card"><div className="stacked-visuals" aria-hidden="true">{stackImages.map((image, index) => <img src={image} alt="" className={`stacked-visual stacked-${index + 1}`} key={image} />)}</div><div className="showcase-copy"><h3>Made to become yours</h3><p>Start with a polished visual, then tune the color, motion, and mood until it feels unmistakably you.</p></div></article></div><article className="showcase-card showcase-unlimited"><div className="unlimited-marquees"><ShowcaseMarquee images={[...leftImages, ...rightImages]} /><ShowcaseMarquee images={[...rightImages, ...leftImages]} reverse /></div><div className="unlimited-action"><a href="#top"><Bolt size={23} fill="currentColor" />Create without limits</a></div><div className="showcase-copy"><h3>Unlimited motion, zero limits</h3><p>One studio, endless visual directions. Create freely for your next launch, client work, and everything in between.</p></div></article></section>;
}

export default function LandingPage() {
  return <main className="landing"><Header /><Hero /><CategoryGrid /><VisualEngine /><StudioTools /><PopularPresets /><StudioShowcase /><StudioFooter /></main>;
}
