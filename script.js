document.addEventListener("DOMContentLoaded", () => {
  initActiveNavHighlight();
  initContactForm();
});

/**
 * Resalta el enlace de navegación correspondiente a la sección visible.
 */
function initActiveNavHighlight() {
  const navLinks = Array.from(document.querySelectorAll("header nav a[href^='#']"));
  if (!navLinks.length) return;

  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if (!sections.length || !("IntersectionObserver" in window)) return;

  const setActiveLink = (id) => {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible.length > 0) {
        setActiveLink(visible[0].target.id);
      }
    },
    {
      rootMargin: "-25% 0px -55% 0px",
      threshold: [0.1, 0.25, 0.5],
    }
  );

  sections.forEach((section) => observer.observe(section));
}

/**
 * Valida y gestiona el envío del formulario de contacto con feedback accesible.
 * Soporta envío real vía fetch si configuras `data-endpoint` en el <form>,
 * o muestra un estado de confirmación simulado en modo estático.
 */
function initContactForm() {
  const form = document.querySelector("#contacto form");
  if (!form) return;

  const emailInput = form.querySelector("input[type='email']");
  const messageInput = form.querySelector("textarea");
  const submitBtn = form.querySelector("button[type='submit']");

  // Evita que el navegador bloquee con su popup nativo si queremos mostrar nuestro mensaje
  form.setAttribute("novalidate", "");

  const statusBox = document.createElement("div");
  statusBox.className = "form-status";
  statusBox.setAttribute("role", "status");
  statusBox.setAttribute("aria-live", "polite");
  statusBox.hidden = true;
  form.appendChild(statusBox);

  const showStatus = (type, text) => {
    statusBox.hidden = false;
    statusBox.className = `form-status form-status--${type}`;
    statusBox.textContent = text;
  };

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput ? emailInput.value.trim() : "";
    const message = messageInput ? messageInput.value.trim() : "";

    if (!email || !isValidEmail(email)) {
      showStatus("error", "Por favor ingresa un correo electrónico válido.");
      emailInput?.focus();
      return;
    }

    if (message.length < 10) {
      showStatus("error", "Escribe un mensaje un poco más detallado (al menos 10 caracteres).");
      messageInput?.focus();
      return;
    }

    const originalBtnText = submitBtn ? submitBtn.textContent : "Enviar mensaje";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Enviando...";
    }

    const endpoint = form.dataset.endpoint;

    try {
      if (endpoint) {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ email, message }),
        });

        if (!response.ok) {
          throw new Error(`Error HTTP ${response.status}`);
        }

        form.reset();
        showStatus("success", "¡Gracias por escribir! Tu mensaje fue enviado correctamente.");
      } else {
        // Simulación breve para entornos estáticos sin backend conectado
        await new Promise((resolve) => setTimeout(resolve, 450));
        form.reset();
        showStatus(
          "success",
          "Mensaje validado y listo (modo demostración). Conecta un endpoint como Formspree si deseas recibir correos reales."
        );
      }
    } catch (error) {
      showStatus(
        "error",
        "No se pudo enviar el mensaje en este momento. Intenta nuevamente o contáctame por LinkedIn."
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
}
