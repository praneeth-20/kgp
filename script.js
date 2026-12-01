document.addEventListener("DOMContentLoaded", () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // -----------------------------------------
    // 1. INTERACTIVE CARD SPOTLIGHT EFFECT
    // -----------------------------------------
    if (finePointer && !prefersReducedMotion) {
        const spotlightCards = document.querySelectorAll(".spotlight-card");
        spotlightCards.forEach(card => {
            card.addEventListener("mousemove", (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
                card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
            });
        });
    }

    // -----------------------------------------
    // 2. SCROLL PROGRESS, NAVBAR & SCROLL-SPY
    // -----------------------------------------
    const navbar = document.getElementById("navbar");
    const scrollProgress = document.getElementById("scroll-progress");
    const navLinks = document.querySelectorAll(".nav-link");
    const trackedSections = Array.from(navLinks)
        .map(link => {
            const targetId = link.getAttribute("href");
            const section = targetId ? document.querySelector(targetId) : null;
            return section ? { link, section } : null;
        })
        .filter(Boolean);

    function updateScrollUI() {
        const scrollTop = window.scrollY;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

        if (scrollProgress && maxScroll > 0) {
            const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
            scrollProgress.style.width = `${pct}%`;
        }

        if (navbar) {
            navbar.classList.toggle("scrolled", scrollTop > 40);
        }

        const scrollPos = scrollTop + (navbar ? navbar.offsetHeight : 0) + 140;
        const nearBottom = window.innerHeight + scrollTop >= document.documentElement.scrollHeight - 24;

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

    window.addEventListener("scroll", updateScrollUI, { passive: true });
    updateScrollUI();

    // -----------------------------------------
    // 3. MOBILE NAVIGATION DRAWER
    // -----------------------------------------
    const mobileToggle = document.getElementById("mobile-toggle-btn");
    const navMenu = document.getElementById("nav-menu-id");

    if (mobileToggle && navMenu) {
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
    }

    // -----------------------------------------
    // 4. SCROLL REVEAL ANIMATIONS
    // -----------------------------------------
    const revealElements = document.querySelectorAll(".scroll-reveal");

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
        revealElements.forEach(el => el.classList.add("active"));
    } else {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("active");
                    observer.unobserve(entry.target);
                }
            });
        }, {
            root: null,
            threshold: 0.08,
            rootMargin: "0px 0px -24px 0px"
        });

        revealElements.forEach(el => revealObserver.observe(el));
    }

    // -----------------------------------------
    // 5. CONTACT FORM SUBMISSION (FormSubmit)
    // -----------------------------------------
    const contactForm = document.getElementById("contact-form");
    const submitBtn = document.getElementById("submit-form-btn");
    const statusMsg = document.getElementById("form-status-msg");

    if (contactForm && submitBtn && statusMsg) {
        const btnText = submitBtn.querySelector(".btn-text");
        const btnIcon = submitBtn.querySelector(".btn-icon");

        function resetSubmitButton() {
            submitBtn.disabled = false;
            if (btnText) btnText.textContent = "Send Message";
            if (btnIcon) btnIcon.innerHTML = `<i class="fa-solid fa-paper-plane" aria-hidden="true"></i>`;
        }

        contactForm.addEventListener("submit", (e) => {
            e.preventDefault();
            if (!contactForm.checkValidity()) return;

            submitBtn.disabled = true;
            if (btnText) btnText.textContent = "Sending...";
            if (btnIcon) btnIcon.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i>`;
            statusMsg.className = "form-status sending";
            statusMsg.textContent = "Sending message...";

            const formData = new FormData(contactForm);
            const dataObj = Object.fromEntries(formData);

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
            .then(() => {
                resetSubmitButton();
                statusMsg.className = "form-status success";
                statusMsg.textContent = "Message sent. Thanks for reaching out.";
                contactForm.reset();

                setTimeout(() => {
                    statusMsg.textContent = "";
                }, 6000);
            })
            .catch(error => {
                resetSubmitButton();
                statusMsg.className = "form-status error";
                statusMsg.textContent = "Could not send right now. Please email gpraneeth.karanam@gmail.com directly.";
                console.error("Submission error:", error);

                setTimeout(() => {
                    statusMsg.textContent = "";
                }, 6000);
            });
        });
    }

    // -----------------------------------------
    // 6. EMAIL COPY UTILITY
    // -----------------------------------------
    const copyEmailBtn = document.getElementById("copy-email-btn");
    const emailText = document.getElementById("email-text");

    if (copyEmailBtn && emailText && navigator.clipboard) {
        copyEmailBtn.addEventListener("click", () => {
            const textToCopy = emailText.textContent.trim();
            navigator.clipboard.writeText(textToCopy)
                .then(() => {
                    const icon = copyEmailBtn.querySelector("i");
                    if (icon) icon.className = "fa-solid fa-check";

                    const existingTooltip = copyEmailBtn.querySelector(".copy-tooltip");
                    if (existingTooltip) existingTooltip.remove();

                    const tooltip = document.createElement("span");
                    tooltip.className = "copy-tooltip";
                    tooltip.textContent = "Copied!";
                    copyEmailBtn.appendChild(tooltip);

                    setTimeout(() => {
                        if (icon) icon.className = "fa-regular fa-copy";
                        tooltip.remove();
                    }, 2000);
                })
                .catch(err => {
                    console.error("Failed to copy text:", err);
                });
        });
    }
});
