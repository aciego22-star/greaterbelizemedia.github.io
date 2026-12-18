/* ============================================================================
   Careers — a speculative application, sent to ICB's Corporate Office.

   WHAT ICB ASKED FOR. Rofel Nunez, 14 Dec 2026: "For launch, we'd like
   to keep it simple with a short line on the site, something like:
   'Interested in working with ICB? Send your CV to
   icb@icbinsurance.com with "Careers" in the subject line.' We'd like
   to come back to the full Careers section with you later on."

   So the destination below is not a choice. It is the address ICB
   named, with the subject line ICB named, and nothing on this page
   invents a recruitment process ICB has not described: no vacancies,
   no stages, no promise of a reply.

   WHY IT IS A FORM RATHER THAN A LINE. Albert's instruction, same day:
   make it a portal that takes the CV and the cover letter, and have
   the back end deliver to that address. A form asks for the things a
   person forgets to put in an email, and it saves an applicant
   composing one from nothing.

   HOW IT ACTUALLY SENDS, which is the part worth reading before
   changing anything here.

   This site is static. There is no server of ours between the form
   and ICB, so a submit has to be handed to something that will carry
   it. Two routes exist and the page uses both, in order:

   1. THE UPLOAD. The form posts to the host's own form handler, which
      accepts the files and forwards them. That handler finds the forms
      it serves by reading a deploy's HTML for its own attributes, and
      those attributes name the host. They are NOT on this page, for
      the same reason no other vendor is named in anything ICB
      receives: they sit in __forms.html, which nothing links to, and
      the handler matches a submission to the form by the form-name
      field in the body rather than by the page it came from. The post
      is made with fetch so the answer can be read, rather than letting
      the browser navigate away to a page we do not control.

      The consequence is that this page and __forms.html have to
      declare the same fields. The handler keeps what it was told
      about and drops the rest, so a field added here and not there is
      a question an applicant answers and ICB never sees, with nothing
      visibly broken at either end. check/careers.js compares the two.

   2. THE EMAIL, if the upload does not answer. The applicant is told
      plainly, handed a pre-addressed email with their own answers
      already in it, and asked to attach the two files themselves.

   THE ONE THING THIS MUST NEVER DO is tell somebody their application
   was sent when it was not. A person applying for a job is owed that
   more than most: they will not chase it, and they will assume
   silence is a decision. So success is only ever shown for a response
   the handler actually accepted. Every other outcome, including a
   network that died mid-upload, falls to route 2 and says so.

   STILL TO DO WITH ICB, and ICB should know before launch: the host
   needs to be told which address to forward submissions to. Until it
   is, an upload is accepted and sits in the host's dashboard rather
   than arriving at icb@icbinsurance.com. That is a one-time setting,
   it is written up in DEPLOY.md, and route 2 is unaffected by it.
   ========================================================================== */
window.ICB = window.ICB || {};
ICB.views = ICB.views || {};

(function () {
  "use strict";

  var T = ICB.T;

  /* ICB's address and ICB's subject line, both from their 14 Dec note.
     The subject is what lets the Corporate Office sort these out of a
     general inbox, so it travels with the email route as well as the
     upload. */
  var TO = "icb@icbinsurance.com";
  var SUBJECT = "Careers";

  /* The size limit, which is the WHOLE REQUEST, not each file.

     The host's form handler refuses any submission larger than 8 MB,
     and it counts everything in the post: both files, every typed
     answer, and the multipart wrapping round each of them. The first
     version of this page checked each file against 8 MB on its own, so
     a 5 MB CV and a 5 MB letter passed here and failed at the host.

     So the copy promises 7 MB for the two files together, and the
     check enforces it in binary megabytes (7 x 1024 x 1024 bytes).
     That makes the promise true whichever way the applicant's computer
     counts: Windows shows binary megabytes, so a pair it calls 7.0 MB
     passes, and a Mac shows decimal ones, so a pair it calls 7.3 MB
     still passes. At most the files come to 7,340,032 bytes, which
     leaves about 650 KB under the host's ceiling (taken as decimal
     8,000,000, the stricter reading) for the typed answers and the
     wrapping.

     REQUEST_MAX is the second check, on the estimated size of the
     whole post. It only bites if somebody pastes a book into the
     message box, but it is what makes the arithmetic above hold for
     every applicant rather than nearly all of them. PART_OVERHEAD is a
     generous allowance for the boundary and headers round each field;
     the real figure is under 200 bytes.

     A comfortable size for a CV and a letter; a portfolio belongs in a
     link. Change LIMIT_MB and the copy follows, in both languages. */
  var LIMIT_MB = 7;
  var FILES_MAX = LIMIT_MB * 1024 * 1024;
  var REQUEST_MAX = 7900000;
  var PART_OVERHEAD = 256;

  /* What a page of THIS site looks like from the inside. Every page
     the build writes, the 404 included, loads both of these, and the
     host's own confirmation of a submission loads neither. See the
     note at the fetch below for why it matters; check/careers.js
     fails the build's check if any page stops carrying them. */
  var OUR_PAGE = /js\/router\.js|css\/site\.css/;

  function field(opts) {
    var id = "cr-" + opts.id;
    var optional = opts.required ? "" :
      ' <span class="field-optional">(' + ICB.render.esc(T("optional", "opcional")) + ")</span>";
    var input;
    if (opts.type === "textarea") {
      input = '<textarea class="input" id="' + id + '" name="' + opts.id + '" rows="4"' +
        (opts.required ? " required" : "") + "></textarea>";
    } else if (opts.type === "file") {
      input = '<input class="input input--file" type="file" id="' + id + '" name="' + opts.id + '"' +
        ' accept=".pdf,.doc,.docx,application/pdf,application/msword,' +
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document"' +
        (opts.required ? " required" : "") + ">";
    } else {
      input = '<input class="input" type="' + (opts.type || "text") + '" id="' + id + '"' +
        ' name="' + opts.id + '"' + (opts.autocomplete ? ' autocomplete="' + opts.autocomplete + '"' : "") +
        (opts.required ? " required" : "") + ">";
    }
    return '<div class="field">' +
      '<label for="' + id + '">' + ICB.render.esc(opts.label) + optional + "</label>" +
      input +
      (opts.help ? '<p class="help">' + ICB.render.esc(opts.help) + "</p>" : "") +
      "</div>";
  }

  ICB.views.careers = {
    title: { en: "Careers | ICB", es: "Trabaje con ICB | ICB" },
    render: function () {
      var R = ICB.render;

      var form =
        /* No host attributes here, on purpose: they would print the
           name of the service ICB's site runs on into the page source.
           They live in __forms.html instead, which nothing links to.
           See the note at the top of that file. */
        '<form class="careers-form" data-careers-form name="careers" method="POST"' +
          ' enctype="multipart/form-data" novalidate>' +
          '<input type="hidden" name="form-name" value="careers">' +
          /* The honeypot. A person never sees it, a robot fills it in,
             and the host throws away anything that arrives with it
             filled. Hidden from assistive technology too, so nobody is
             ever read a field they are not meant to answer. */
          '<p class="careers-hp" aria-hidden="true">' +
            '<label>Company website<input name="company-website" tabindex="-1" autocomplete="off"></label>' +
          "</p>" +

          '<div class="careers-grid">' +
            field({ id: "name", label: T("Full name", "Nombre completo"),
                    autocomplete: "name", required: true }) +
            field({ id: "email", label: T("Email", "Correo electrónico"),
                    type: "email", autocomplete: "email", required: true }) +
            field({ id: "phone", label: T("Phone or WhatsApp", "Teléfono o WhatsApp"),
                    type: "tel", autocomplete: "tel" }) +
            field({ id: "role", label: T("Area you are interested in", "Área que le interesa"),
                    help: T("For example motor claims, underwriting, a branch counter.",
                            "Por ejemplo reclamos de vehículos, suscripción, atención en sucursal.") }) +
          "</div>" +

          field({ id: "about", label: T("Anything you would like ICB to know", "Algo que quiera que ICB sepa"),
                  type: "textarea" }) +

          '<div class="careers-grid">' +
            field({ id: "cv", label: T("Your CV", "Su CV"), type: "file", required: true,
                    help: T("PDF or Word. Up to " + LIMIT_MB + " MB for both files together.",
                            "PDF o Word. Hasta " + LIMIT_MB + " MB entre los dos archivos.") }) +
            field({ id: "letter", label: T("Cover letter", "Carta de presentación"), type: "file",
                    help: T("PDF or Word. Up to " + LIMIT_MB + " MB for both files together.",
                            "PDF o Word. Hasta " + LIMIT_MB + " MB entre los dos archivos.") }) +
          "</div>" +

          '<p class="help" data-careers-error hidden></p>' +
          '<div class="form-nav">' +
            '<button type="submit" class="btn btn-primary btn-lg" data-careers-send>' +
              R.esc(T("Send my application", "Enviar mi solicitud")) + "</button>" +
          "</div>" +
        "</form>";

      return '' +
        '<section class="page-hero on-dark" aria-labelledby="careers-title">' +
          '<div class="page-hero-art art-panel" data-img-slot="careers-hero" aria-hidden="true">' +
            ICB.art.panel("business") + "</div>" +
          '<div class="shell page-hero-inner">' +
            R.crumbsHome({ en: "Careers", es: "Trabaje con ICB" }) +
            '<span class="eyebrow">' + T("Careers", "Trabaje con ICB") + "</span>" +
            '<h1 id="careers-title">' +
              T("Interested in working with ICB?", "¿Le interesa trabajar con ICB?") + "</h1>" +
            '<p class="hero-lead">' + T(
              "Send your CV and a cover letter through the form below. It goes to ICB's Corporate Office in Belize City.",
              "Envíe su CV y una carta de presentación con el formulario de abajo. Llega a la Oficina Corporativa de ICB en la Ciudad de Belice.") + "</p>" +
          "</div>" +
        "</section>" +

        '<section class="section" aria-labelledby="apply-title">' +
          '<div class="shell">' +
            R.sectionHead({
              eyebrow: { en: "Apply", es: "Postule" },
              title: { en: "Send ICB your application.", es: "Envíe su solicitud a ICB." },
              sub: { en: "Fill in your details, attach your CV, and press send. Nothing here is kept on this website.",
                     es: "Complete sus datos, adjunte su CV y presione enviar. Nada de esto se guarda en este sitio web." },
              id: "apply-title"
            }) +
            '<div class="careers-panel rv">' + form + "</div>" +

            /* Shown in place of the form once the host has accepted it,
               and never before. */
            '<div class="careers-panel careers-done" data-careers-done hidden>' +
              '<h3>' + R.esc(T("Your application is with ICB.", "Su solicitud está con ICB.")) + "</h3>" +
              '<p>' + R.esc(T(
                "ICB's Corporate Office has your CV. There is nothing else for you to do.",
                "La Oficina Corporativa de ICB tiene su CV. No hay nada más que usted deba hacer.")) + "</p>" +
            "</div>" +

            /* And in place of it when the upload could not be made, with
               the route ICB named in their own note. */
            '<div class="careers-panel careers-fallback" data-careers-fallback hidden>' +
              '<h3>' + R.esc(T("Send it by email instead.", "Envíela por correo.")) + "</h3>" +
              '<p>' + R.esc(T(
                "The upload could not be completed just now, so your application has not reached ICB. Your answers are in the email below. Attach your CV and your cover letter to it and send it.",
                "La carga no se pudo completar, así que su solicitud no llegó a ICB. Sus respuestas están en el correo de abajo. Adjúntele su CV y su carta de presentación y envíelo.")) + "</p>" +
              '<div class="form-nav">' +
                '<a class="btn btn-primary" data-careers-mailto href="mailto:' + TO + '">' +
                  R.esc(T("Open the email", "Abrir el correo")) + "</a>" +
                '<a class="btn btn-outline" href="mailto:' + TO + '?subject=' + SUBJECT + '">' +
                  R.esc(TO) + "</a>" +
              "</div>" +
            "</div>" +

            /* ICB's own instruction, kept on the page for anyone who
               would rather not use a form at all. */
            '<p class="careers-direct">' +
              R.esc(T("Prefer to write to ICB yourself? Send your CV to",
                      "\u00bfPrefiere escribirle a ICB usted mismo? Envíe su CV a")) + " " +
              '<a href="mailto:' + TO + "?subject=" + SUBJECT + '">' + R.esc(TO) + "</a> " +
              R.esc(T('with "' + SUBJECT + '" in the subject line.',
                      'con "' + SUBJECT + '" en el asunto.')) + "</p>" +
          "</div>" +
        "</section>" +

        '<section class="section section--tint" aria-label="' +
            T("Vacancies", "Vacantes") + '">' +
          '<div class="shell">' +
            '<p class="notice rv">' + ICB.art.glyph("question") + "<span>" + R.esc(T(
              "Vacancy announcements are coming to this page. Until then it is open for general applications, and ICB will have your CV on hand when a role comes up.",
              "Los anuncios de vacantes llegarán a esta página. Hasta entonces queda abierta para solicitudes generales, e ICB tendrá su CV a mano cuando surja un puesto.")) + "</span></p>" +
          "</div>" +
        "</section>";
    },

    mounted: function (mount) {
      var form = mount.querySelector("[data-careers-form]");
      if (!form) return;
      var panel = form.closest(".careers-panel");
      var done = mount.querySelector("[data-careers-done]");
      var fallback = mount.querySelector("[data-careers-fallback]");
      var errorLine = form.querySelector("[data-careers-error]");
      var button = form.querySelector("[data-careers-send]");
      var mailto = mount.querySelector("[data-careers-mailto]");

      function say(msg) {
        errorLine.textContent = msg;
        errorLine.hidden = !msg;
      }

      /* Everything the applicant typed, as an email they can send
         themselves. The files cannot travel in a mailto link, which is
         why the fallback copy asks for them by name rather than
         pretending they came along. */
      function buildMailto() {
        var get = function (n) {
          var el = form.querySelector('[name="' + n + '"]');
          return el && el.value ? el.value.trim() : "";
        };
        var lines = [
          T("Name", "Nombre") + ": " + get("name"),
          T("Email", "Correo") + ": " + get("email"),
          T("Phone", "Teléfono") + ": " + get("phone"),
          T("Area of interest", "Área de interés") + ": " + get("role"),
          "",
          get("about"),
          "",
          /* Bracketed, and written to the applicant rather than to ICB.
             This draft opens with nothing attached, so a line claiming
             the CV is attached would be false at the moment it is read,
             and would stay false for anyone who forgets. As a note it
             is honest either way: left in, it tells ICB to ask. */
          T("[Attach your CV and cover letter to this email before sending.]",
            "[Adjunte su CV y su carta de presentación a este correo antes de enviarlo.]")
        ];
        return "mailto:" + TO +
          "?subject=" + encodeURIComponent(SUBJECT) +
          "&body=" + encodeURIComponent(lines.join("\n"));
      }

      function toFallback() {
        if (mailto) mailto.setAttribute("href", buildMailto());
        if (panel) panel.hidden = true;
        fallback.hidden = false;
        fallback.setAttribute("tabindex", "-1");
        fallback.focus();
      }

      function showDone() {
        if (panel) panel.hidden = true;
        done.hidden = false;
        done.setAttribute("tabindex", "-1");
        done.focus();
      }

      /* The size of the two files, and an estimate of the whole post
         that errs high: every field the form will send, typed answers
         in UTF-8 with line breaks counted as the two bytes they become
         in transit, plus PART_OVERHEAD for each part's wrapping. */
      function bytesOf(text) {
        var n = typeof TextEncoder === "function" ?
          new TextEncoder().encode(text).length : text.length * 3;
        return n + (text.match(/\n/g) || []).length;
      }
      function measure() {
        var files = 0;
        var request = PART_OVERHEAD;
        Array.prototype.forEach.call(form.elements, function (el) {
          if (!el.name || el.disabled) return;
          request += PART_OVERHEAD + bytesOf(el.name);
          if (el.type === "file") {
            var f = el.files && el.files[0];
            if (f) {
              files += f.size;
              request += f.size + bytesOf(f.name) + (f.type || "").length;
            }
          } else {
            request += bytesOf(el.value || "");
          }
        });
        return { files: files, request: request };
      }

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        say("");

        /* The browser's own validation, asked for rather than relied
           on: novalidate is set so this runs at a moment of our
           choosing and the message lands in one place. */
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        /* Measured before anything is sent, so nobody waits through
           an upload the host was always going to refuse. Both
           messages point at ICB's address below the form, which takes
           files of any size the applicant's own email will carry. */
        var size = measure();
        if (size.files > FILES_MAX) {
          say(T("Your CV and cover letter come to more than " + LIMIT_MB + " MB together, which is more than this form can send. Please attach smaller files, or email them to ICB at the address below.",
                "Su CV y su carta de presentación suman más de " + LIMIT_MB + " MB, más de lo que este formulario puede enviar. Adjunte archivos más pequeños o envíelos por correo a ICB a la dirección de abajo."));
          return;
        }
        if (size.request > REQUEST_MAX) {
          say(T("Your application is too large for this form to send. Please shorten your message, or email ICB at the address below.",
                "Su solicitud es demasiado grande para enviarla con este formulario. Acorte su mensaje o escriba a ICB a la dirección de abajo."));
          return;
        }

        button.disabled = true;
        var was = button.textContent;
        button.textContent = T("Sending", "Enviando");

        var restore = function () {
          button.disabled = false;
          button.textContent = was;
        };

        if (typeof fetch !== "function" || typeof FormData !== "function") {
          restore();
          toFallback();
          return;
        }

        /* Posted to the site root, NOT to this page's own address.

           This was wrong first time round and cost a night of
           debugging, so it is worth the paragraph. The handler does
           match a submission to its form by the form-name field in the
           body, but it only inspects posts made to the root or to the
           registration file. A post to a sub-path such as /careers is
           not examined at all: the CDN simply serves the page that
           lives there, with a 200, and the submission goes nowhere.

           A 200 therefore does NOT prove the submission was taken. It
           proved only that something answered. The first live test
           showed the applicant a thank you, recorded nothing, and
           emailed nobody, which is the exact failure this file was
           written to make impossible.

           So the answer is read, not just its status. Success needs
           all three of these, and anything else goes to the email
           route:

           1. A 2xx status. A 404 means the form was never registered,
              which is what happens on any host that is not the one this
              is built for, and on the local server this is developed
              against. A 413 is a request over the host's size limit.

           2. A response from THIS site's own origin (type "basic").
              The browser follows redirects on its own and turns a
              redirected POST into a GET, which drops the application.
              A redirect to another host, such as the domain redirect
              from the review subdomain, ends at a page this script may
              not read, or fails outright: either way, not a success.

           3. A body that is NOT one of this site's pages. This is the
              test that catches the sub-path failure above, and any
              redirect that lands back on the site: both end at an
              ordinary page, which answers 200 and carries OUR_PAGE.
              The handler's own confirmation is a small page of the
              host's, which does not.

           What 3 deliberately does NOT do is refuse every redirect.
           The host's documentation says a visitor who submits is
           "redirected" to its confirmation page without giving the
           status code, so a redirect that ends at that page may be how
           a genuine success arrives. Refusing it would tell every real
           applicant their application failed, and ICB would get each
           one twice. That reading is confirmed only by a live
           submission: DEPLOY.md, "Live test, after every deploy that
           changes the form".

           The dashboard count is still the only real proof, and it is
           the thing to check after any change here. */
        fetch("/", { method: "POST", body: new FormData(form) })
          .then(function (res) {
            if (!res || !res.ok || res.type !== "basic") return false;
            return res.text().then(function (body) {
              return !OUR_PAGE.test(body);
            });
          })
          .then(function (accepted) {
            restore();
            if (accepted) showDone(); else toFallback();
          })
          .catch(function () {
            restore();
            toFallback();
          });
      });
    }
  };
})();
