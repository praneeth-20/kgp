document.addEventListener("DOMContentLoaded", () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // -----------------------------------------
    // 1. PRELOADER ANIMATION
    // -----------------------------------------
    const preloader = document.getElementById("preloader");
    const percentEl = document.querySelector(".status-percent");
    const bar = document.querySelector(".loading-bar");
    const heroSection = document.querySelector(".hero-section");

    let hasSeenPreloader = false;
    try {
        hasSeenPreloader = sessionStorage.getItem("kgp_preloader_seen") === "1";
    } catch (_) {
        hasSeenPreloader = false;
    }

    if (!preloader || prefersReducedMotion || hasSeenPreloader) {
        if (preloader) {
            preloader.style.display = "none";
            preloader.style.visibility = "hidden";
        }
        document.body.style.overflow = "auto";
        if (heroSection) heroSection.classList.add("loaded");
    } else {
        document.body.style.overflow = "hidden";
        let progress = 0;
        const intervalTime = 12; // ms
        const increment = 3;

        const preloaderInterval = setInterval(() => {
            progress += increment;
            if (progress >= 100) {
                progress = 100;
                clearInterval(preloaderInterval);

                try {
                    sessionStorage.setItem("kgp_preloader_seen", "1");
                } catch (_) {
                    // Ignore storage errors in private browsing modes
                }

                setTimeout(() => {
                    preloader.style.opacity = 0;
                    preloader.style.visibility = "hidden";
                    document.body.style.overflow = "auto";
                    if (heroSection) heroSection.classList.add("loaded");
                }, 250);
            }

            if (percentEl) percentEl.textContent = `${progress}%`;
            if (bar) bar.style.width = `${progress}%`;
        }, intervalTime);
    }


    // -----------------------------------------
    // 2. CUSTOM CURSOR
    // -----------------------------------------
    const cursorDot = document.querySelector(".custom-cursor-dot");
    const cursorGlow = document.querySelector(".custom-cursor-glow");

    if (finePointer && !prefersReducedMotion && cursorDot && cursorGlow) {
        let mouseX = 0;
        let mouseY = 0;
        let currentX = 0;
        let currentY = 0;
        let cursorInitialized = false;

        document.addEventListener("mousemove", (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;

            if (!cursorInitialized) {
                currentX = mouseX;
                currentY = mouseY;
                cursorInitialized = true;
                document.body.classList.add("cursor-visible");
            } else {
                document.body.classList.add("cursor-visible");
            }

            cursorDot.style.left = `${mouseX}px`;
            cursorDot.style.top = `${mouseY}px`;
        });

        document.documentElement.addEventListener("mouseleave", () => {
            document.body.classList.remove("cursor-visible");
        });

        function animateCursor() {
            const ease = 0.15;
            currentX += (mouseX - currentX) * ease;
            currentY += (mouseY - currentY) * ease;

            cursorGlow.style.left = `${currentX}px`;
            cursorGlow.style.top = `${currentY}px`;

            requestAnimationFrame(animateCursor);
        }
        animateCursor();

        const hoverables = document.querySelectorAll("a, button, input, textarea, .skill-badge, .project-card, .timeline-card");
        hoverables.forEach(item => {
            item.addEventListener("mouseenter", () => {
                document.body.classList.add("custom-cursor-active");
            });
            item.addEventListener("mouseleave", () => {
                document.body.classList.remove("custom-cursor-active");
            });
        });
    }


    // -----------------------------------------
    // 3. CANVAS PARTICLE SYSTEM
    // -----------------------------------------
    const canvas = document.getElementById("bg-canvas");
    const ctx = canvas.getContext("2d");
    
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    
    let particles = [];
    const maxParticles = window.innerWidth < 768 ? 40 : 100;
    const connectionDist = 110;
    let mouse = { x: null, y: null, radius: 150 };

    window.addEventListener("mousemove", (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    window.addEventListener("mouseleave", () => {
        mouse.x = null;
        mouse.y = null;
    });

    window.addEventListener("resize", () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    class Particle {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.vx = (Math.random() - 0.5) * 0.4;
            this.vy = (Math.random() - 0.5) * 0.4;
            this.radius = Math.random() * 1.5 + 1;
            
            // Randomly pick a color scheme (cyan or purple)
            this.color = Math.random() > 0.5 ? "rgba(0, 240, 255, 0.4)" : "rgba(157, 78, 221, 0.4)";
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;

            // Boundaries wrap
            if (this.x < 0 || this.x > width) this.vx = -this.vx;
            if (this.y < 0 || this.y > height) this.vy = -this.vy;

            // Mouse repulsion
            if (mouse.x !== null && mouse.y !== null) {
                const dx = this.x - mouse.x;
                const dy = this.y - mouse.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < mouse.radius) {
                    const force = (mouse.radius - dist) / mouse.radius;
                    const angle = Math.atan2(dy, dx);
                    // Push away gently
                    this.x += Math.cos(angle) * force * 1.2;
                    this.y += Math.sin(angle) * force * 1.2;
                }
            }
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
        }
    }

    // Initialize particles
    for (let i = 0; i < maxParticles; i++) {
        particles.push(new Particle());
    }

    // Connect particles with lines
    function drawConnections() {
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const p1 = particles[i];
                const p2 = particles[j];
                const dx = p1.x - p2.x;
                const dy = p1.y - p2.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < connectionDist) {
                    // Line opacity decreases as distance increases
                    const alpha = (1 - dist / connectionDist) * 0.15;
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    
                    // Create gradient lines for extra tech aesthetics
                    const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
                    grad.addColorStop(0, p1.color.replace("0.4", alpha.toString()));
                    grad.addColorStop(1, p2.color.replace("0.4", alpha.toString()));
                    
                    ctx.strokeStyle = grad;
                    ctx.lineWidth = 0.8;
                    ctx.stroke();
                }
            }
        }
    }

    // Animation Loop
    function loop() {
        ctx.clearRect(0, 0, width, height);

        particles.forEach(p => {
            if (!prefersReducedMotion) p.update();
            p.draw();
        });

        drawConnections();
        if (!prefersReducedMotion) {
            requestAnimationFrame(loop);
        }
    }
    loop();


    // -----------------------------------------
    // 4. NAVBAR SCROLL CLASS & SCROLL-SPY
    // -----------------------------------------
    const navbar = document.getElementById("navbar");
    const navLinks = document.querySelectorAll(".nav-link");
    const trackedSections = Array.from(navLinks)
        .map(link => {
            const targetId = link.getAttribute("href");
            const section = targetId ? document.querySelector(targetId) : null;
            return section ? { link, section } : null;
        })
        .filter(Boolean);

    function updateNavState() {
        if (window.scrollY > 50) {
            navbar.classList.add("scrolled");
        } else {
            navbar.classList.remove("scrolled");
        }

        const scrollPos = window.scrollY + (navbar ? navbar.offsetHeight : 0) + 120;
        const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 20;

        let activeEntry = null;
        if (nearBottom && trackedSections.length > 0) {
            activeEntry = trackedSections[trackedSections.length - 1];
        } else {
            for (const entry of trackedSections) {
                if (scrollPos >= entry.section.offsetTop) {
                    activeEntry = entry;
                }
            }
        }

        trackedSections.forEach(({ link }) => {
            link.classList.toggle("active", activeEntry ? link === activeEntry.link : false);
        });
    }

    window.addEventListener("scroll", updateNavState, { passive: true });
    updateNavState();


    // -----------------------------------------
    // 5. MOBILE NAVIGATION TOGGLE
    // -----------------------------------------
    const mobileToggle = document.getElementById("mobile-toggle-btn");
    const navMenu = document.getElementById("nav-menu-id");

    function setMenuOpen(isOpen) {
        navMenu.classList.toggle("active", isOpen);
        mobileToggle.classList.toggle("active", isOpen);
        mobileToggle.setAttribute("aria-expanded", String(isOpen));
    }

    mobileToggle.addEventListener("click", () => {
        setMenuOpen(!navMenu.classList.contains("active"));
    });

    navLinks.forEach(link => {
        link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && navMenu.classList.contains("active")) {
            setMenuOpen(false);
            mobileToggle.focus();
        }
    });


    // -----------------------------------------
    // 6. SCROLL REVEAL ANIMATIONS (Intersection Observer)
    // -----------------------------------------
    const revealElements = document.querySelectorAll(".scroll-reveal, .timeline-item");

    if (prefersReducedMotion) {
        revealElements.forEach(el => el.classList.add("active"));
    } else {
        const revealCallback = (entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("active");
                    observer.unobserve(entry.target);
                }
            });
        };

        const revealObserver = new IntersectionObserver(revealCallback, {
            root: null,
            threshold: 0.08,
            rootMargin: "0px 0px -30px 0px"
        });

        revealElements.forEach(el => {
            revealObserver.observe(el);
        });
    }


    // -----------------------------------------
    // 7. CONTACT FORM SUBMISSION (FormSubmit)
    // -----------------------------------------
    const contactForm = document.getElementById("contact-form");
    const submitBtn = document.getElementById("submit-form-btn");
    const statusMsg = document.getElementById("form-status-msg");
    const btnText = submitBtn.querySelector(".btn-text");
    const btnIcon = submitBtn.querySelector(".btn-icon");

    contactForm.addEventListener("submit", (e) => {
        e.preventDefault();

        // Check if browser native validation passed
        if (!contactForm.checkValidity()) return;

        // Visual Sending State
        submitBtn.disabled = true;
        btnText.textContent = "Transmitting Wave...";
        btnIcon.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i>`;
        statusMsg.className = "form-status sending";
        statusMsg.textContent = "> Establishing secure uplink...";

        // Collect Form Data
        const formData = new FormData(contactForm);
        const dataObj = Object.fromEntries(formData);

        // Send real email via FormSubmit AJAX endpoint
        fetch("https://formsubmit.co/ajax/gpraneeth.karanam@gmail.com", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(dataObj)
        })
        .then(response => {
            if (!response.ok) {
                throw new Error("Network response was not ok");
            }
            return response.json();
        })
        .then(data => {
            // Success State
            submitBtn.disabled = false;
            btnText.textContent = "Transmit Signal";
            btnIcon.innerHTML = `<i class="fa-solid fa-paper-plane"></i>`;
            
            statusMsg.className = "form-status success";
            statusMsg.textContent = "> SIGNAL TRANSMITTED SUCCESSFULLY. Uplink established.";
            
            // Clear fields
            contactForm.reset();
            
            // Remove message after a delay
            setTimeout(() => {
                statusMsg.textContent = "";
            }, 6000);
        })
        .catch(error => {
            // Error State
            submitBtn.disabled = false;
            btnText.textContent = "Transmit Signal";
            btnIcon.innerHTML = `<i class="fa-solid fa-paper-plane"></i>`;
            
            statusMsg.className = "form-status error";
            statusMsg.textContent = "> ERROR: Uplink compromised. Transmission failed.";
            console.error("Submission error:", error);
            
            setTimeout(() => {
                statusMsg.textContent = "";
            }, 6000);
        });
    });

    // -----------------------------------------
    // 8. EMAIL COPY UTILITY
    // -----------------------------------------
    const copyEmailBtn = document.getElementById("copy-email-btn");
    const emailText = document.getElementById("email-text");

    if (copyEmailBtn && emailText) {
        copyEmailBtn.addEventListener("click", () => {
            const textToCopy = emailText.textContent.trim();
            navigator.clipboard.writeText(textToCopy)
                .then(() => {
                    const icon = copyEmailBtn.querySelector("i");
                    icon.className = "fa-solid fa-check";
                    icon.style.color = "var(--color-cyan)";
                    
                    const existingTooltip = copyEmailBtn.querySelector(".copy-tooltip");
                    if (existingTooltip) existingTooltip.remove();

                    const tooltip = document.createElement("span");
                    tooltip.className = "copy-tooltip";
                    tooltip.textContent = "Copied!";
                    copyEmailBtn.appendChild(tooltip);

                    setTimeout(() => {
                        icon.className = "fa-regular fa-copy";
                        icon.style.color = "";
                        tooltip.remove();
                    }, 2000);
                })
                .catch(err => {
                    console.error("Failed to copy text: ", err);
                });
        });
    }
});
