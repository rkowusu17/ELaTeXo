"use client";

import React from "react";
import Navbar from "../components/landing/Navbar";
import HeroSection from "../components/landing/HeroSection";
import StatsSection from "../components/landing/StatsSection";
import TrustedBySection from "../components/landing/TrustedBySection";
import FeaturesSection from "../components/landing/FeaturesSection";
import HowItWorksSection from "../components/landing/HowItWorksSection";
import ArchitectureSection from "../components/landing/ArchitectureSection";
import DemoSection from "../components/landing/DemoSection";
import FAQSection from "../components/landing/FAQSection";
import CTASection from "../components/landing/CTASection";
import Footer from "../components/landing/Footer";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-bg overflow-x-hidden text-white font-sans scroll-smooth">
      
      {/* Navbar overlay */}
      <Navbar />

      {/* Hero Section */}
      <HeroSection />

      {/* Stats Metric Section */}
      {/* <StatsSection /> */}

      {/* Trusted By Pills Section */}
      <TrustedBySection />

      {/* Features Grid Section */}
      <FeaturesSection />

      {/* Pipeline workflow Timeline */}
      <HowItWorksSection />

      {/* Architecture System Diagrams */}
      {/* <ArchitectureSection /> */}

      {/* Interactive Sandbox Playground */}
      <DemoSection />

      {/* Accordion FAQ list */}
      {/* <FAQSection /> */}

      {/* Conversion Banner Section */}
      {/* <CTASection /> */}

      {/* Sitemap Footer */}
      <Footer />

    </div>
  );
}
