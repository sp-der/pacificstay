"use client";

import { useEffect } from "react";

const revealGroups = [
  ".intro-copy-section .eyebrow, .intro-copy-section .display-heading, .intro-copy-section .lead-copy",
  ".section-heading-row > *",
  ".stay-card",
  ".path-card .path-content > *",
  ".management-top > *",
  ".service-card",
  ".management-feature-image, .management-feature-copy > *",
  ".quote-break-content > *",
  ".jami-story-grid > *",
  ".reviews-heading > *",
  ".review-card",
  ".personal-contact-grid > *",
  ".site-footer .footer-grid > *, .site-footer .footer-bottom > *",
];

const easeInOutCubic = (progress: number) =>
  progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2;

export default function HomeMotion() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    const hero = document.getElementById("top");
    const root = document.querySelector<HTMLElement>("main");
    const heroActionButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".hero-actions button"),
    );
    const meetJamiButton = document.querySelector<HTMLButtonElement>(".hero-bottom button");

    if (!header || !hero || !root) return;

    const html = document.documentElement;
    const targets = new Set<HTMLElement>();
    let frame = 0;
    let primingFrame = 0;
    let primingFrameTwo = 0;
    let cinematicScrollFrame = 0;

    revealGroups.forEach((selector) => {
      const group = Array.from(root.querySelectorAll<HTMLElement>(selector));

      group.forEach((element, index) => {
        element.classList.add("motion-reveal");
        element.style.setProperty("--motion-delay", `${Math.min(index, 4) * 45}ms`);

        if (element.matches(".display-heading, h2, h3")) {
          element.classList.add("motion-heading");
        }

        if (element.matches(".stay-card, .service-card, .review-card")) {
          element.classList.add("motion-card");
        }

        if (element.matches(".management-feature-image, .jami-portrait-frame")) {
          element.classList.add("motion-image");
        }

        targets.add(element);
      });
    });

    html.classList.add("motion-ready");

    const updatePageMotion = () => {
      const cutoff = header.offsetHeight + 18;
      const heroBottom = hero.getBoundingClientRect().bottom;
      header.classList.toggle("header-outside-hero", heroBottom <= cutoff);

      const revealLine = window.innerHeight * 0.88;

      targets.forEach((element) => {
        if (element.classList.contains("motion-in")) return;

        const rect = element.getBoundingClientRect();
        const hasEnteredViewport = rect.top <= revealLine && rect.bottom >= 0;

        if (hasEnteredViewport) {
          element.classList.add("motion-in");
        }
      });
    };

    const scheduleUpdate = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(updatePageMotion);
    };

    const cinematicScrollTo = (targetId: string, event: MouseEvent) => {
      const destination = document.getElementById(targetId);
      if (!destination) return;

      event.preventDefault();
      event.stopPropagation();

      window.cancelAnimationFrame(cinematicScrollFrame);

      const startY = window.scrollY;
      const scrollMargin = Number.parseFloat(window.getComputedStyle(destination).scrollMarginTop) || 0;
      const targetY = Math.max(0, destination.getBoundingClientRect().top + window.scrollY - scrollMargin);
      const distance = targetY - startY;
      const duration = Math.min(1500, Math.max(1050, Math.abs(distance) * 0.22));
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeInOutCubic(progress);

        window.scrollTo(0, startY + distance * eased);

        if (progress < 1) {
          cinematicScrollFrame = window.requestAnimationFrame(step);
        } else {
          window.scrollTo(0, targetY);
        }
      };

      cinematicScrollFrame = window.requestAnimationFrame(step);
    };

    const discussPropertyButton = heroActionButtons[1];

    const handleDiscussProperty = (event: MouseEvent) => cinematicScrollTo("owner-inquiry", event);
    const handleMeetJami = (event: MouseEvent) => cinematicScrollTo("story", event);

    primingFrame = window.requestAnimationFrame(() => {
      primingFrameTwo = window.requestAnimationFrame(updatePageMotion);
    });

    discussPropertyButton?.addEventListener("click", handleDiscussProperty);
    meetJamiButton?.addEventListener("click", handleMeetJami);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(primingFrame);
      window.cancelAnimationFrame(primingFrameTwo);
      window.cancelAnimationFrame(cinematicScrollFrame);
      discussPropertyButton?.removeEventListener("click", handleDiscussProperty);
      meetJamiButton?.removeEventListener("click", handleMeetJami);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      header.classList.remove("header-outside-hero");
      html.classList.remove("motion-ready");

      targets.forEach((element) => {
        element.classList.remove("motion-reveal", "motion-heading", "motion-card", "motion-image", "motion-in");
        element.style.removeProperty("--motion-delay");
      });
    };
  }, []);

  return null;
}
