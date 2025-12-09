"use client"

import { useRef, useEffect } from "react"
import Link from "next/link"
import { ArrowRight, Bot, TrendingUp, Zap, Shield, Clock, BarChart3, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import { PWAInstallButton } from "@/components/pwa-install-button"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

export default function Home() {
  const heroRef = useRef(null)
  const statsRef = useRef(null)
  const featuresRef = useRef(null)
  const benefitsRef = useRef(null)

  useEffect(() => {
    // Smooth scroll for navigation links
    const handleSmoothScroll = (e: Event) => {
      const target = e.target as HTMLAnchorElement
      const href = target.getAttribute('href')
      
      if (href && href.startsWith('#')) {
        e.preventDefault()
        const element = document.querySelector(href)
        if (element) {
          element.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          })
        }
      }
    }

    const navLinks = document.querySelectorAll('a[href^="#"]')
    navLinks.forEach(link => {
      link.addEventListener('click', handleSmoothScroll)
    })

    // Cleanup function for smooth scroll
    const cleanup = () => {
      navLinks.forEach(link => {
        link.removeEventListener('click', handleSmoothScroll)
      })
    }

    // Helper function to split text into characters
    const splitTextIntoChars = (element: HTMLElement) => {
      const text = element.textContent || ""
      
      // Store original classes and styles
      const originalClasses = element.className
      const computedStyle = window.getComputedStyle(element)
      
      element.innerHTML = ""
      element.style.display = "block"
      
      return text.split("").map((char) => {
        const span = document.createElement("span")
        span.textContent = char === " " ? "\u00A0" : char
        span.style.display = "inline-block"
        span.style.willChange = "transform, opacity"
        
        // Preserve gradient for line 2
        if (originalClasses.includes('bg-gradient')) {
          span.className = originalClasses
        }
        
        element.appendChild(span)
        return span
      })
    }

    // Hero animations - GSAP website style with character animations
    const ctx = gsap.context(() => {
      // Add small delay to ensure DOM is ready
      setTimeout(() => {
        const line1 = document.querySelector(".hero-title-line-1")
        const line2 = document.querySelector(".hero-title-line-2")
        
        let chars1: HTMLElement[] = []
        let chars2: HTMLElement[] = []
        
        if (line1 instanceof HTMLElement && line1.textContent?.trim()) {
          chars1 = splitTextIntoChars(line1)
        }
        if (line2 instanceof HTMLElement && line2.textContent?.trim()) {
          chars2 = splitTextIntoChars(line2)
        }
        
        if (chars1.length === 0 && chars2.length === 0) return

        // Create main timeline for hero sequence
        const heroTl = gsap.timeline({ defaults: { ease: "power4.out" } })

        // Animate hero title characters with stagger - GSAP signature effect
        if (chars1.length > 0) {
          heroTl.from(chars1, {
            scale: 0,
            autoAlpha: 0,
            y: 100,
            rotationX: -90,
            transformOrigin: "0% 50% -50",
            duration: 1,
            stagger: {
              amount: 0.5,
              from: "start"
            },
            ease: "back.out(1.7)"
          })
          
          // Add spinning effect to specific letters in "Predict" - single spin
          // Spin letters at index 0 (P), 2 (e), 5 (c)
          if (chars1[0]) {
            gsap.to(chars1[0], {
              rotationY: 360,
              duration: 0.8,
              ease: "power2.inOut",
              delay: 1.2
            })
          }
          if (chars1[2]) {
            gsap.to(chars1[2], {
              rotation: 360,
              duration: 0.9,
              ease: "power2.inOut",
              delay: 1.4
            })
          }
          if (chars1[5]) {
            gsap.to(chars1[5], {
              rotationY: 360,
              duration: 0.85,
              ease: "power2.inOut",
              delay: 1.6
            })
          }
        }
        
        if (chars2.length > 0) {
          heroTl.from(chars2, {
            scale: 0,
            autoAlpha: 0,
            y: 100,
            rotationX: -90,
            transformOrigin: "0% 50% -50",
            duration: 1,
            stagger: {
              amount: 0.6,
              from: "start"
            },
            ease: "back.out(1.7)"
          }, chars1.length > 0 ? "-=0.6" : 0) // Overlap timing
          
          // Add spinning effect to specific letters in "Anything" - single spin
          // Spin letters at index 0 (A), 3 (t), 6 (n)
          if (chars2[0]) {
            gsap.to(chars2[0], {
              rotationY: 360,
              duration: 0.8,
              ease: "power2.inOut",
              delay: 1.8
            })
          }
          if (chars2[3]) {
            gsap.to(chars2[3], {
              rotation: 360,
              duration: 0.9,
              ease: "power2.inOut",
              delay: 2
            })
          }
          if (chars2[6]) {
            gsap.to(chars2[6], {
              rotationY: 360,
              duration: 0.85,
              ease: "power2.inOut",
              delay: 2.2
            })
          }
        }
        
        // Badge appears with subtle scale
        heroTl.from(".hero-badge", {
          scale: 0.9,
          autoAlpha: 0,
          duration: 0.6,
          ease: "back.out(1.7)"
        }, "-=0.6")

        // Description fades in smoothly
        heroTl.from(".hero-description", {
          autoAlpha: 0,
          y: 30,
          duration: 0.8,
          ease: "power3.out"
        }, "-=0.3")

        // Buttons appear with scale
        heroTl.from(".hero-button", {
          scale: 0.95,
          autoAlpha: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: "back.out(1.7)"
        }, "-=0.4")
      }, 100) // Small delay to ensure DOM is ready

      // Stats animation with scale
      gsap.from(".stat-item", {
        scrollTrigger: {
          trigger: statsRef.current,
          start: "top 80%",
          toggleActions: "play none none reverse"
        },
        scale: 0.8,
        autoAlpha: 0,
        y: 50,
        duration: 1,
        stagger: 0.15,
        ease: "back.out(1.4)"
      })

      // Features cards animation - scale zoom effect
      gsap.fromTo(".feature-card", 
        {
          scale: 0.85,
          opacity: 0,
          y: 60
        },
        {
          scrollTrigger: {
            trigger: featuresRef.current,
            start: "top 75%",
            toggleActions: "play none none none"
          },
          scale: 1,
          opacity: 1,
          y: 0,
          duration: 1,
          stagger: {
            amount: 0.6,
            from: "start"
          },
          ease: "power4.out"
        }
      )

      // Benefits section animations
      gsap.from(".benefit-item", {
        scrollTrigger: {
          trigger: benefitsRef.current,
          start: "top 75%",
          toggleActions: "play none none reverse"
        },
        autoAlpha: 0,
        x: -50,
        duration: 1,
        stagger: 0.15,
        ease: "power3.out"
      })

      gsap.from(".benefit-card", {
        scrollTrigger: {
          trigger: benefitsRef.current,
          start: "top 75%",
          toggleActions: "play none none reverse"
        },
        scale: 0.9,
        autoAlpha: 0,
        x: 50,
        duration: 1.2,
        ease: "power4.out"
      })

      // Section titles with scale effect
      gsap.utils.toArray(".section-title").forEach((title: any) => {
        gsap.from(title, {
          scrollTrigger: {
            trigger: title,
            start: "top 85%",
            toggleActions: "play none none reverse"
          },
          scale: 0.9,
          autoAlpha: 0,
          y: 40,
          duration: 1,
          ease: "power4.out"
        })
      })
    }, heroRef)

    return () => {
      ctx.revert()
      cleanup()
    }
  }, [])
  return (
    <div ref={heroRef} className="flex min-h-screen flex-col bg-white dark:bg-black text-black dark:text-white">
      {/* Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-gray-200 dark:border-white/10 bg-white/80 dark:bg-black/80 backdrop-blur-xl">
        <div className="container mx-auto flex h-20 items-center justify-between px-6">
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="relative">
              <Bot className="h-8 w-8 text-black dark:text-white transition-transform group-hover:scale-110" />
              <div className="absolute inset-0 bg-black/20 dark:bg-white/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <span className="font-bold text-2xl">Agent X</span>
          </Link>
          
          <nav className="hidden md:flex gap-10">
            <Link href="#features" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors">
              Features
            </Link>
            <Link href="#benefits" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors">
              Benefits
            </Link>
            <Link href="#metrics" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors">
              Metrics
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <PWAInstallButton />
            <ThemeToggle />
            <Button asChild className="bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-200 text-white dark:text-black font-semibold">
              <Link href="/dashboard">
                Dashboard <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
        {/* Dramatic gradient background */}
        <div className="absolute inset-0 bg-gradient-to-b from-gray-100 via-white to-gray-50 dark:from-gray-900/20 dark:via-black dark:to-black" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(0,0,0,0.05),transparent_50%)] dark:bg-[radial-gradient(circle_at_50%_-20%,rgba(255,255,255,0.1),transparent_50%)]" />
        
        {/* Animated grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,.03)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.03)_1px,transparent_1px)] bg-[size:100px_100px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000,transparent)]" />
        
        <div className="container mx-auto px-6 relative z-10">
          <div className="mx-auto max-w-6xl text-center space-y-12">
            {/* Main heading with GSAP-style typography */}
            <div className="space-y-6">
              <h1 className="hero-title text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-black tracking-tighter leading-none">
                <span className="hero-title-line-1 block text-black dark:text-white">Multi-Agent</span>
                <span className="hero-title-line-2 block bg-gradient-to-r from-gray-700 via-gray-500 to-gray-600 dark:from-white dark:via-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
                  Intelligence
                </span>
              </h1>
              
              <div className="hero-badge inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-300 dark:border-white/30 bg-gray-100 dark:bg-white/10 backdrop-blur-sm">
                <div className="h-2 w-2 rounded-full bg-black dark:bg-white animate-pulse" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-100">Autonomous Predictive Maintenance System</span>
              </div>
            </div>
            
            <p className="hero-description mx-auto max-w-3xl text-xl sm:text-2xl text-gray-600 dark:text-gray-400 font-light leading-relaxed">
              Harness the power of collaborative AI agents to predict equipment failures, optimize maintenance schedules, and prevent costly downtime.
              Real-time monitoring, intelligent anomaly detection, and automated decision-making for industrial operations.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center pt-4">
              <Button size="lg" asChild className="hero-button text-lg px-8 py-6 bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-200 text-white dark:text-black font-bold rounded-full transition-all hover:scale-105">
                <Link href="/dashboard">
                  View Dashboard <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="ghost" asChild className="hero-button text-lg px-8 py-6 text-black dark:text-white hover:text-gray-700 dark:hover:text-gray-300 font-semibold rounded-full border border-gray-300 dark:border-white/20 hover:border-gray-400 dark:hover:border-white/50 transition-all">
                <Link href="#features">See How It Works</Link>
              </Button>
            </div>

            {/* Stats with minimal design */}
            <div ref={statsRef} className="grid grid-cols-3 gap-12 pt-20 max-w-3xl mx-auto">
              <div className="stat-item space-y-3">
                <p className="text-5xl font-black text-black dark:text-white">85%</p>
                <p className="text-sm text-gray-500 uppercase tracking-wider">Failure Prediction</p>
              </div>
              <div className="stat-item space-y-3">
                <p className="text-5xl font-black text-black dark:text-white">60%</p>
                <p className="text-sm text-gray-500 uppercase tracking-wider">Cost Reduction</p>
              </div>
              <div className="stat-item space-y-3">
                <p className="text-5xl font-black text-black dark:text-white">24/7</p>
                <p className="text-sm text-gray-500 uppercase tracking-wider">Monitoring</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-32 bg-gray-50 dark:bg-black border-t border-gray-200 dark:border-white/5" ref={featuresRef}>
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-4xl text-center mb-24">
            <h2 className="section-title text-5xl sm:text-6xl font-black tracking-tighter mb-6">
              <span className="text-black dark:text-white">Powerful</span>
              <span className="block bg-gradient-to-r from-gray-700 to-gray-500 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">Features</span>
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-400 font-light">
              Everything you need to maintain peak performance across your production lines
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto w-full">
            <Card className="feature-card bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-white/10 hover:border-gray-400 dark:hover:border-white/50 transition-all duration-500 rounded-2xl backdrop-blur-sm group">
              <CardHeader className="p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/10 mb-6 group-hover:bg-gray-200 dark:group-hover:bg-white/20 transition-colors">
                  <Bot className="h-7 w-7 text-black dark:text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-black dark:text-white mb-3">Multi-Agent AI System</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">
                  Collaborative AI agents work together to predict failures 14 days in advance with 85% accuracy
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="feature-card bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-white/10 hover:border-gray-400 dark:hover:border-white/50 transition-all duration-500 rounded-2xl backdrop-blur-sm group">
              <CardHeader className="p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/10 mb-6 group-hover:bg-gray-200 dark:group-hover:bg-white/20 transition-colors">
                  <TrendingUp className="h-7 w-7 text-black dark:text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-black dark:text-white mb-3">Digital Twin Technology</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">
                  Create virtual replicas of physical assets for real-time simulation and predictive analysis
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="feature-card bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-white/10 hover:border-gray-400 dark:hover:border-white/50 transition-all duration-500 rounded-2xl backdrop-blur-sm group">
              <CardHeader className="p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/10 mb-6 group-hover:bg-gray-200 dark:group-hover:bg-white/20 transition-colors">
                  <Shield className="h-7 w-7 text-black dark:text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-black dark:text-white mb-3">Incident Management</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">
                  Automated incident tracking, root cause analysis, and resolution workflows for faster response
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="feature-card bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-white/10 hover:border-gray-400 dark:hover:border-white/50 transition-all duration-500 rounded-2xl backdrop-blur-sm group">
              <CardHeader className="p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/10 mb-6 group-hover:bg-gray-200 dark:group-hover:bg-white/20 transition-colors">
                  <BarChart3 className="h-7 w-7 text-black dark:text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-black dark:text-white mb-3">Carbon Footprint Tracking</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">
                  Monitor and reduce environmental impact with real-time carbon emissions analytics
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="feature-card bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-white/10 hover:border-gray-400 dark:hover:border-white/50 transition-all duration-500 rounded-2xl backdrop-blur-sm group">
              <CardHeader className="p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/10 mb-6 group-hover:bg-gray-200 dark:group-hover:bg-white/20 transition-colors">
                  <Clock className="h-7 w-7 text-black dark:text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-black dark:text-white mb-3">Smart Maintenance Scheduling</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">
                  AI-driven scheduling optimizes maintenance windows based on equipment health and production demand
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="feature-card bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-white/10 hover:border-gray-400 dark:hover:border-white/50 transition-all duration-500 rounded-2xl backdrop-blur-sm group">
              <CardHeader className="p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/10 mb-6 group-hover:bg-gray-200 dark:group-hover:bg-white/20 transition-colors">
                  <Zap className="h-7 w-7 text-black dark:text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-black dark:text-white mb-3">Real-Time Monitoring</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">
                  24/7 monitoring of temperature, vibration, load, and performance across all production lines
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-32 bg-white dark:bg-black border-t border-gray-200 dark:border-white/5" ref={benefitsRef}>
        <div className="container mx-auto px-6">
          <div className="grid gap-16 lg:grid-cols-2 items-center max-w-7xl mx-auto">
            <div className="space-y-10">
              <h2 className="section-title text-5xl font-black tracking-tighter">
                <span className="text-black dark:text-white">Why Choose</span>
                <span className="block bg-gradient-to-r from-gray-700 to-gray-500 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">Agent X?</span>
              </h2>
              
              <div className="space-y-8">
                <div className="benefit-item flex gap-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/30">
                    <CheckCircle className="h-6 w-6 text-black dark:text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-black dark:text-white mb-2">Reduce Unplanned Downtime</h3>
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                      Predict failures up to 14 days in advance and schedule maintenance proactively
                    </p>
                  </div>
                </div>

                <div className="benefit-item flex gap-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/30">
                    <CheckCircle className="h-6 w-6 text-black dark:text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-black dark:text-white mb-2">Increase Production Efficiency</h3>
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                      Optimize performance with real-time insights and automated adjustments
                    </p>
                  </div>
                </div>

                <div className="benefit-item flex gap-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/30">
                    <CheckCircle className="h-6 w-6 text-black dark:text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-black dark:text-white mb-2">Lower Maintenance Costs</h3>
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                      Extend equipment lifespan and reduce emergency repairs with predictive maintenance
                    </p>
                  </div>
                </div>

                <div className="benefit-item flex gap-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/30">
                    <CheckCircle className="h-6 w-6 text-black dark:text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-black dark:text-white mb-2">Enterprise-Grade Security</h3>
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                      Bank-level encryption and compliance with industry standards
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Card className="benefit-card bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-white/10 rounded-2xl backdrop-blur-sm">
              <CardHeader className="p-8 border-b border-gray-200 dark:border-white/10">
                <CardTitle className="flex items-center gap-3 text-2xl font-bold text-black dark:text-white">
                  <div className="h-3 w-3 rounded-full bg-black dark:bg-white animate-pulse shadow-lg shadow-black/50 dark:shadow-white/50" />
                  Live Production Status
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between py-4 border-b border-gray-100 dark:border-white/5">
                  <span className="text-base font-medium text-black dark:text-white">Line A - Operational</span>
                  <Badge className="bg-gray-100 dark:bg-white/20 text-black dark:text-white border border-gray-300 dark:border-white/30 font-bold">100%</Badge>
                </div>
                <div className="flex items-center justify-between py-4 border-b border-gray-100 dark:border-white/5">
                  <span className="text-base font-medium text-black dark:text-white">Line B - Operational</span>
                  <Badge className="bg-gray-100 dark:bg-white/20 text-black dark:text-white border border-gray-300 dark:border-white/30 font-bold">98%</Badge>
                </div>
                <div className="flex items-center justify-between py-4 border-b border-gray-100 dark:border-white/5">
                  <span className="text-base font-medium text-black dark:text-white">Line C - Maintenance Soon</span>
                  <Badge className="bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border border-yellow-500/50 dark:border-yellow-500/30 font-bold">87%</Badge>
                </div>
                <div className="flex items-center justify-between py-4">
                  <span className="text-base font-medium text-black dark:text-white">Line D - Operational</span>
                  <Badge className="bg-gray-100 dark:bg-white/20 text-black dark:text-white border border-gray-300 dark:border-white/30 font-bold">95%</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="metrics" className="py-32 bg-gradient-to-b from-gray-50 via-white to-gray-50 dark:from-black dark:via-gray-900/20 dark:to-black border-t border-gray-200 dark:border-white/5 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,0.03),transparent_70%)] dark:bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.05),transparent_70%)]" />
        <div className="container mx-auto px-6 relative z-10">
          <div className="mx-auto max-w-3xl text-center space-y-10">
            <h2 className="text-5xl sm:text-6xl font-black tracking-tighter">
              <span className="text-black dark:text-white">Ready to</span>
              <span className="block bg-gradient-to-r from-gray-700 to-gray-500 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">Transform?</span>
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-400 font-light leading-relaxed">
              Join hundreds of manufacturers already using Agent X to prevent downtime and optimize operations.
            </p>
            <Button size="lg" asChild className="text-lg px-10 py-7 bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-200 text-white dark:text-black font-bold rounded-full transition-all hover:scale-105 shadow-2xl shadow-black/25 dark:shadow-white/25">
              <Link href="/dashboard">
                Start Free Trial <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-white/5 py-16 bg-gray-50 dark:bg-black">
        <div className="container mx-auto px-6">
          <div className="grid gap-12 md:grid-cols-4 max-w-7xl mx-auto">
            <div className="space-y-6">
              <div className="flex items-center space-x-3">
                <Bot className="h-8 w-8 text-black dark:text-white" />
                <span className="font-bold text-2xl text-black dark:text-white">Agent X</span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-500 leading-relaxed">
                AI-powered predictive maintenance for modern manufacturing.
              </p>
            </div>
            
            <div>
              <h3 className="font-bold text-black dark:text-white mb-6">Product</h3>
              <ul className="space-y-3 text-sm text-gray-500">
                <li><Link href="#features" className="hover:text-black dark:hover:text-white transition-colors">Features</Link></li>
                <li><Link href="#benefits" className="hover:text-black dark:hover:text-white transition-colors">Benefits</Link></li>
                <li><Link href="#pricing" className="hover:text-black dark:hover:text-white transition-colors">Pricing</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold text-black dark:text-white mb-6">Company</h3>
              <ul className="space-y-3 text-sm text-gray-500">
                <li><Link href="#about" className="hover:text-black dark:hover:text-white transition-colors">About</Link></li>
                <li><Link href="#blog" className="hover:text-black dark:hover:text-white transition-colors">Blog</Link></li>
                <li><Link href="#careers" className="hover:text-black dark:hover:text-white transition-colors">Careers</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold text-black dark:text-white mb-6">Legal</h3>
              <ul className="space-y-3 text-sm text-gray-500">
                <li><Link href="#privacy" className="hover:text-black dark:hover:text-white transition-colors">Privacy</Link></li>
                <li><Link href="#terms" className="hover:text-black dark:hover:text-white transition-colors">Terms</Link></li>
                <li><Link href="#security" className="hover:text-black dark:hover:text-white transition-colors">Security</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="mt-16 pt-8 border-t border-gray-200 dark:border-white/5 text-center text-sm text-gray-600 dark:text-gray-600">
            <p>© 2025 Agent X. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
