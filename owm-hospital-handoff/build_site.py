# Generates the v2 Orange Walk Multicare Hospital site.
import re, html, os

ROOT = '/home/user/greaterbelizemedia.github.io/owm-hospital/'
LUCIDE = '/tmp/claude-0/-home-user-greaterbelizemedia-github-io/712e35c0-5c07-5330-9239-36bb2a8221eb/scratchpad/probe/node_modules/lucide-static/icons/'
TEL = 'tel:+5016752328'
PHONE = '+501 675-2328'
MAPS = 'https://maps.app.goo.gl/bQK8yfCe71UAQs5s5?g_st=ic'
FB = 'https://www.facebook.com/share/18UztZg9Fo/?mibextid=wwXIfr'
FB_SVG = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5.5v3.5H8V21h3.8v-7.5h2.7l.5-3.5h-3.2V7.8c0-.9.5-1.3 1.4-1.3H15z"/></svg>'

E = html.escape

def icon(name, cls='i'):
    src = open(LUCIDE + name + '.svg', encoding='utf-8').read()
    inner = src[src.index('>', src.index('<svg')) + 1:src.rindex('</svg>')].strip()
    inner = re.sub(r'\s+', ' ', inner)
    return ('<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>')

def tx(en, es, tag='span', cls=None, extra=''):
    c = ' class="' + cls + '"' if cls else ''
    return '<' + tag + c + extra + ' data-es="' + E(es) + '">' + E(en) + '</' + tag + '>'

DOCS = [
    ('rosita', 'Dr. Rosita', 'General & Laparoscopic Surgeon', 'Cirugía general y laparoscópica', 'surgery'),
    ('chavez', 'Dr. Chavez', 'Orthopedic Surgeon', 'Cirugía ortopédica', 'surgery'),
    ('vanegas', 'Dr. Vanegas', 'Anesthesiologist', 'Anestesiología', 'surgery'),
    ('chi', 'Dr. Chi', 'OB-GYN', 'Ginecología y obstetricia', 'maternity'),
    ('simons', 'Dr. Simons', 'Urologist', 'Urología', 'surgery'),
    ('pena', 'Dr. Peña', 'Gastroenterologist', 'Gastroenterología', 'internal'),
    ('danger', 'Dr. Danger', 'Internist Specialist', 'Medicina interna', 'internal'),
    ('duarte', 'Dr. Duarte', 'Radiologist', 'Radiología', 'imaging'),
    ('samos', 'Dr. Samos', 'Pediatrician', 'Pediatría', 'maternity'),
    ('constanza', 'Dr. Constanza', 'Pediatrician', 'Pediatría', 'maternity'),
    ('zuniga', 'Dr. Zuniga', 'General Doctor', 'Medicina general', 'internal'),
]
DOC = {d[0]: d for d in DOCS}
CENTERS = {
    'imaging': ('Diagnostic Imaging', 'Imagenología diagnóstica'),
    'surgery': ('Surgery', 'Cirugía'),
    'emergency': ('Emergency Care', 'Atención de emergencia'),
    'maternity': ('Maternity & Pediatrics', 'Maternidad y pediatría'),
    'internal': ('Internal Medicine', 'Medicina interna'),
}

def photo(key):
    return 'assets/media/portraits/' + key + '.webp'

def doc_attrs(key):
    k, name, en, es, center = DOC[key]
    return (' data-doc data-name="' + E(name) + '" data-spec-en="' + E(en) + '" data-spec-es="' + E(es) +
            '" data-photo="' + photo(k) + '"')

# ------------------------------------------------------------------ chrome
def header(active):
    links = [('centers.html', 'Centers', 'Centros'), ('specialists.html', 'Specialists', 'Especialistas'),
             ('patients.html', 'Patients', 'Pacientes'), ('whats-new.html', "What's New", 'Novedades'),
             ('about.html', 'About', 'Nosotros'),
             ('contact.html', 'Contact', 'Contacto')]
    lis = ''.join('<li><a href="' + h + '"' + (' aria-current="page"' if h == active else '') +
                  ' data-es="' + E(es) + '">' + E(en) + '</a></li>' for h, en, es in links)
    return '''<a class="skip-link" href="#main" data-es="Ir al contenido principal">Skip to main content</a>

<div class="emergency-strip" role="region" aria-label="Emergency contact" data-es-aria="Contacto de emergencia">
  <div class="wrap">
    <p class="strip-msg">''' + icon('siren', 'i i-sm') + tx('Medical emergency?', '¿Emergencia médica?') + ' ' + tx('Call the hospital now:', 'Llame al hospital ahora:', 'span', 'strip-long') + ''' <a href="''' + TEL + '''">''' + PHONE + '''</a></p>
    <p class="strip-loc">''' + tx('Mile 56.5 Philip Goldson Highway, Orange Walk, Belize', 'Milla 56.5, carretera Philip Goldson, Orange Walk, Belice') + '''</p>
  </div>
</div>

<header class="site-head">
  <div class="wrap head-in">
    <a class="brand" href="index.html" aria-label="Orange Walk Multicare Hospital, home" data-es-aria="Orange Walk Multicare Hospital, inicio">
      <img class="crest" src="assets/images/logo-160.webp" alt="" width="44" height="44">
      <span class="wordmark"><span class="wm-top">Orange Walk</span><span class="wm-sub">Multicare Hospital</span></span>
    </a>
    <nav class="main-nav" id="main-nav" aria-label="Main navigation" data-es-aria="Navegación principal">
      <ul class="nav-links">''' + lis + '''</ul>
      <div class="nav-panel-extra">
        <div class="more-links">
          <a href="gallery.html" data-es="Galería">Gallery</a>
          <a href="insights.html" data-es="Salud y Noticias">Insights</a>
          <a href="owm-ai.html">OWM AI</a>
        </div>
        <a class="btn btn-primary btn-block" href="appointment.html" data-book>''' + icon('calendar-check') + tx('Book a visit', 'Agendar visita') + '''</a>
        <a class="btn btn-emergency btn-block" href="''' + TEL + '''">''' + icon('phone') + tx('Call emergency desk', 'Llamar a emergencias') + '''</a>
      </div>
    </nav>
    <div class="head-actions">
      <a class="er-desk" href="''' + TEL + '''" aria-label="Call the emergency desk, +501 675-2328" data-es-aria="Llamar a emergencias, +501 675-2328">
        <span class="er-dot">''' + icon('phone', 'i i-sm') + '''</span>
        <span class="er-text">''' + tx('Emergency desk', 'Emergencias', 'small') + '''<b>675-2328</b></span>
      </a>
      <div class="lang-switch" role="group" aria-label="Language" data-es-aria="Idioma">
        <button type="button" class="lang-btn" data-lang="en" aria-pressed="true" lang="en">EN</button>
        <button type="button" class="lang-btn" data-lang="es" aria-pressed="false" lang="es">ES</button>
      </div>
      <a class="btn btn-primary btn-sm btn-book-head" href="appointment.html" data-book data-es="Agendar visita">Book a visit</a>
      <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="main-nav" aria-label="Open menu" data-es-aria="Abrir menú">''' + icon('menu', 'i i-open') + icon('x', 'i i-close') + '''</button>
    </div>
  </div>
</header>'''

def footer():
    return '''<footer class="site-foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <div class="foot-brand">
          <img src="assets/images/logo-160.webp" alt="" width="46" height="46">
          <span class="wordmark"><span class="wm-top">Orange Walk</span><span class="wm-sub">Multicare Hospital</span></span>
        </div>
        <p class="foot-tag" data-es="Lo mejor en atención médica y quirúrgica, cerca de usted.">The best in surgical and medical care, close to home.</p>
      </div>
      <div>
        <h4 data-es="Atención">Care</h4>
        <ul>
          <li><a href="centers.html" data-es="Centros de excelencia">Centers of Excellence</a></li>
          <li><a href="specialists.html" data-es="Especialistas">Specialists</a></li>
          <li><a href="patients.html" data-es="Información para pacientes">Patient information</a></li>
          <li><a href="appointment.html" data-book data-es="Agendar visita">Book a visit</a></li>
        </ul>
      </div>
      <div>
        <h4 data-es="Hospital">Hospital</h4>
        <ul>
          <li><a href="about.html" data-es="Nosotros">About</a></li>
          <li><a href="gallery.html" data-es="Galería">Gallery</a></li>
          <li><a href="whats-new.html" data-es="Novedades">What's New</a></li>
          <li><a href="insights.html" data-es="Salud y Noticias">Insights</a></li>
          <li><a href="owm-ai.html">OWM AI</a></li>
          <li><a href="contact.html" data-es="Contacto">Contact</a></li>
        </ul>
      </div>
      <div>
        <h4 data-es="Contacto">Contact</h4>
        <ul class="foot-contact">
          <li>''' + icon('map-pin') + tx('Mile 56.5 Philip Goldson Highway, Orange Walk, Belize', 'Milla 56.5, carretera Philip Goldson, Orange Walk, Belice') + '''</li>
          <li>''' + icon('phone') + '''<a class="foot-er tnum" href="''' + TEL + '''">''' + PHONE + '''</a></li>
          <li>''' + icon('mail') + '''<a href="mailto:info@owmhospital.bz">info@owmhospital.bz</a></li>
          <li>''' + FB_SVG.replace('class="i"', 'class="i"') + '''<a href="''' + FB + '''" target="_blank" rel="noopener">Facebook</a></li>
        </ul>
      </div>
    </div>
    <div class="foot-bottom">
      <span data-es="© 2026 Orange Walk Multicare Hospital. Dominio previsto: owmhospital.bz. El contenido está sujeto a confirmación del hospital.">© 2026 Orange Walk Multicare Hospital. Intended domain: owmhospital.bz. Content subject to hospital confirmation.</span>
      <span data-es="Vista previa conceptual preparada por Austere Automations.">Concept preview prepared by Austere Automations.</span>
    </div>
  </div>
</footer>'''

def physician_options():
    return ''.join('<option value="' + E(n) + '">' + E(n) + '</option>' for _, n, _, _, _ in DOCS)

def overlays():
    return '''
<dialog class="drawer" id="book-drawer" aria-labelledby="book-title">
  <div class="dlg-head">
    <h2 id="book-title" data-es="Solicitar una cita">Request an appointment</h2>
    <button type="button" class="dlg-close" data-close aria-label="Close" data-es-aria="Cerrar">''' + icon('x') + '''</button>
  </div>
  <div class="dlg-body">
    <div class="notice" role="note">''' + icon('triangle-alert') + '''<p><strong data-es="No use este formulario para una emergencia.">Do not use this form for an emergency.</strong> ''' + tx('Call the hospital directly at +501 675-2328.', 'Llame directamente al hospital al +501 675-2328.') + '''</p></div>
    <form data-demo
      data-msg-en="Demo complete. In production, this request would be sent securely to the hospital, and the team would contact you to confirm."
      data-msg-es="Demostración completa. En producción, esta solicitud se enviaría de forma segura al hospital y el equipo se comunicaría con usted para confirmar.">
      <div class="form-grid">
        <div class="field">
          <label for="bk-name" data-es="Nombre completo">Full name</label>
          <input id="bk-name" name="name" type="text" required autocomplete="name">
          <span class="error-msg" data-es="Escriba su nombre.">Enter your name.</span>
        </div>
        <div class="field">
          <label for="bk-phone" data-es="Teléfono">Telephone</label>
          <input id="bk-phone" name="phone" type="tel" required autocomplete="tel" placeholder="+501" data-es-placeholder="+501">
          <span class="error-msg" data-es="Escriba un número de teléfono para que podamos confirmar.">Enter a telephone number so we can confirm.</span>
        </div>
        <div class="field">
          <label for="bk-email" data-es="Correo electrónico (opcional)">Email (optional)</label>
          <input id="bk-email" name="email" type="email" autocomplete="email">
          <span class="error-msg" data-es="Revise el formato del correo, por ejemplo nombre@ejemplo.com.">Check the email format, for example name@example.com.</span>
        </div>
        <div class="field">
          <label for="bk-center" data-es="Servicio">Service</label>
          <select id="bk-center" name="center" required>
            <option value="" data-es="Elija un servicio">Choose a service</option>
            <option value="imaging" data-es="Imagenología diagnóstica">Diagnostic Imaging</option>
            <option value="surgery" data-es="Cirugía">Surgery</option>
            <option value="maternity" data-es="Maternidad y pediatría">Maternity &amp; Pediatrics</option>
            <option value="internal" data-es="Medicina interna">Internal Medicine</option>
            <option value="specialist" data-es="Consulta con especialista">Specialist consultation</option>
            <option value="general" data-es="Consulta general">General inquiry</option>
          </select>
          <span class="error-msg" data-es="Elija un servicio.">Choose a service.</span>
        </div>
        <div class="field">
          <label for="bk-doc" data-es="Médico (opcional)">Physician (optional)</label>
          <select id="bk-doc" name="doctor">
            <option value="" data-es="Sin preferencia">No preference</option>''' + physician_options() + '''
          </select>
        </div>
        <div class="field">
          <label for="bk-date" data-es="Fecha preferida">Preferred date</label>
          <input id="bk-date" name="date" type="date">
          <span class="hint" data-es="El equipo confirma la fecha final con usted.">The team confirms the final date with you.</span>
        </div>
        <div class="field">
          <label for="bk-msg" data-es="Mensaje breve">Short message</label>
          <textarea id="bk-msg" name="message" rows="3"></textarea>
          <span class="hint" data-es="No incluya síntomas, diagnósticos ni información médica.">Please do not include symptoms, diagnoses or medical information.</span>
        </div>
        <div class="field">
          <label class="consent"><input type="checkbox" required>''' + tx('I understand this is a request, not a confirmed appointment, and agree to be contacted by telephone or email.', 'Entiendo que esto es una solicitud, no una cita confirmada, y acepto que me contacten por teléfono o correo electrónico.') + '''</label>
          <span class="error-msg" data-es="Marque la casilla para continuar.">Tick the box to continue.</span>
        </div>
        <button type="submit" class="btn btn-primary btn-block" data-es="Enviar solicitud">Send request</button>
      </div>
      <p class="form-status" role="status" tabindex="-1"></p>
      <p class="hint" style="margin-top:14px" data-es="Demostración de la propuesta: este formulario no envía ni guarda información.">Proposal demonstration: this form does not send or store any information.</p>
    </form>
  </div>
</dialog>

<dialog class="modal" id="consult-modal" aria-labelledby="consult-title">
  <div class="dlg-head">
    <h2 id="consult-title" data-es="Solicitar una consulta">Request a consultation</h2>
    <button type="button" class="dlg-close" data-close aria-label="Close" data-es-aria="Cerrar">''' + icon('x') + '''</button>
  </div>
  <div class="dlg-body">
    <div class="dlg-doc"><img src="" alt="" width="64" height="64"><div><b></b><span></span></div></div>
    <form data-demo
      data-msg-en="Demo complete. In production, this request would go to the hospital, and the team would contact you to arrange the consultation."
      data-msg-es="Demostración completa. En producción, esta solicitud llegaría al hospital y el equipo se comunicaría con usted para coordinar la consulta.">
      <input type="hidden" name="physician" value="">
      <div class="form-grid">
        <div class="field">
          <label for="cs-name" data-es="Nombre completo">Full name</label>
          <input id="cs-name" name="name" type="text" required autocomplete="name">
          <span class="error-msg" data-es="Escriba su nombre.">Enter your name.</span>
        </div>
        <div class="field">
          <label for="cs-phone" data-es="Teléfono">Telephone</label>
          <input id="cs-phone" name="phone" type="tel" required autocomplete="tel" placeholder="+501" data-es-placeholder="+501">
          <span class="error-msg" data-es="Escriba un número de teléfono para que podamos confirmar.">Enter a telephone number so we can confirm.</span>
        </div>
        <div class="field">
          <label for="cs-date" data-es="Fecha preferida">Preferred date</label>
          <input id="cs-date" name="date" type="date">
        </div>
        <div class="field">
          <label class="consent"><input type="checkbox" required>''' + tx('I understand the team will contact me to confirm, and this is not a booked appointment.', 'Entiendo que el equipo me contactará para confirmar y que esto no es una cita reservada.') + '''</label>
          <span class="error-msg" data-es="Marque la casilla para continuar.">Tick the box to continue.</span>
        </div>
        <button type="submit" class="btn btn-primary btn-block" data-es="Enviar solicitud">Send request</button>
      </div>
      <p class="form-status" role="status" tabindex="-1"></p>
    </form>
  </div>
</dialog>

<nav class="mobile-bar" aria-label="Quick actions" data-es-aria="Acciones rápidas">
  <a class="btn btn-emergency" href="''' + TEL + '''">''' + icon('phone') + tx('Emergency', 'Emergencia') + '''</a>
  <a class="btn btn-primary" href="appointment.html" data-book>''' + icon('calendar-check') + tx('Book a visit', 'Agendar visita') + '''</a>
</nav>'''

def page(fname, active, title_en, title_es, desc_en, desc_es, body):
    out = ('<!DOCTYPE html>\n<html lang="en" class="no-js">\n<head>\n<meta charset="UTF-8">\n'
           '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
           '<meta name="robots" content="noindex, nofollow, noarchive">\n'
           '<meta name="theme-color" content="#0B192C">\n'
           '<title data-es="' + E(title_es) + '">' + E(title_en) + '</title>\n'
           '<meta name="description" content="' + E(desc_en) + '" data-es-content="' + E(desc_es) + '">\n'
           '<link rel="preload" href="assets/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>\n'
           '<link rel="preload" href="assets/fonts/dm-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n'
           '<link rel="stylesheet" href="assets/styles.css">\n'
           '<script src="assets/i18n.js" defer></script>\n<script src="assets/main.js" defer></script>\n'
           '</head>\n<body>\n' + header(active) + '\n\n<main id="main">\n' + body + '\n</main>\n\n' +
           footer() + '\n' + overlays() + '\n</body>\n</html>\n')
    open(ROOT + fname, 'w', encoding='utf-8').write(out)
    print('wrote', fname, round(len(out) / 1024), 'KB')

# ------------------------------------------------------------------ components
def faces(keys):
    return '<span class="faces">' + ''.join('<img src="' + photo(k) + '" alt="" width="32" height="32" loading="lazy">' for k in keys) + '</span>'

def doc_card(key, extra_cls=''):
    k, name, en, es, center = DOC[key]
    cen, ces = CENTERS[center]
    return ('<article class="doc-card reveal' + extra_cls + '" data-center="' + center + '"' + doc_attrs(k) + '>'
            '<div class="doc-photo"><img src="' + photo(k) + '" alt="' + E(name) + '" width="96" height="96" loading="lazy"></div>'
            '<div class="doc-body"><h3 class="doc-name">' + E(name) + '</h3>' +
            tx(en, es, 'span', 'tag') + tx(cen, ces, 'span', 'doc-center') +
            '<button type="button" class="doc-book" data-consult>' + tx('Request consultation', 'Solicitar consulta') + icon('arrow-right', 'i i-sm') + '</button>'
            '</div></article>')

def doc_chip(key):
    k, name, en, es, center = DOC[key]
    return ('<button type="button" class="doc-chip" data-consult' + doc_attrs(k) + '>'
            '<img src="' + photo(k) + '" alt="" width="32" height="32" loading="lazy">' + E(name) +
            ' ' + tx(en, es, 'small') + '</button>')

def tile(cls, center, icon_name, title, desc, keys, docs_label, img=None, note=None):
    cen, ces = title
    body = ''
    if img:
        body += '<img src="' + img[0] + '" alt="" width="' + img[1] + '" height="' + img[2] + '" loading="lazy">'
    body += ('<div class="tile-top"><span class="icon-well">' + icon(icon_name) + '</span>'
             '<span class="tile-arrow" aria-hidden="true">' + icon('arrow-right', 'i i-sm') + '</span></div>')
    body += '<h3 data-es="' + E(ces) + '">' + E(cen) + '</h3>'
    body += tx(desc[0], desc[1], 'p')
    if note:
        body += tx(note[0], note[1], 'p', 'tile-note')
    if keys:
        body += '<div class="tile-docs">' + faces(keys) + tx(docs_label[0], docs_label[1]) + '</div>'
    return '<a class="tile reveal ' + cls + (' tile-photo' if img else '') + '" href="centers.html#' + center + '">' + body + '</a>'


NEWS = [
    {'id': 'ct', 'img': 'assets/media/hero/ct-desktop.webp', 'w': '1672', 'h': '941', 'pos': '70% 50%',
     'tag': ('Diagnostic imaging', 'Imagenología'),
     'title': ('CT scan now available for emergencies', 'Tomografía ahora disponible para emergencias'),
     'body': ('Orange Walk Multicare Hospital now offers CT scans for emergencies, from 8:00 a.m. to 5:00 p.m. Images can be sent to you or your physician through WhatsApp or email.',
              'Orange Walk Multicare Hospital ahora ofrece tomografías para emergencias, de 8:00 a.m. a 5:00 p.m. Las imágenes pueden enviarse a usted o a su médico por WhatsApp o correo electrónico.'),
     'more': ('Call +501 675-2328 for details. Operating days are being confirmed with the hospital.',
              'Llame al +501 675-2328 para más detalles. Los días de operación se están confirmando con el hospital.'),
     'link': ('centers.html#imaging', 'About CT imaging', 'Sobre la tomografía')},
    {'id': 'nhi', 'img': None, 'icon': 'file-check',
     'tag': ('Patients', 'Pacientes'),
     'title': ('OWM now accepts NHI referrals', 'OWM ahora acepta referencias del NHI'),
     'body': ('For registered persons in the Orange Walk and Corozal districts. Bring your NHI referral and identification when you arrive.',
              'Para personas registradas en los distritos de Orange Walk y Corozal. Traiga su referencia del NHI y su identificación al llegar.'),
     'more': ('Eligibility and covered services are set by the NHI programme.', 'La elegibilidad y los servicios cubiertos los determina el programa NHI.'),
     'link': ('patients.html#nhi', 'How NHI referrals work', 'Cómo funcionan las referencias')},
    {'id': 'team', 'img': 'assets/media/hero/team-desktop.webp', 'w': '1672', 'h': '941', 'pos': '50% 40%',
     'tag': ('Our team', 'Nuestro equipo'),
     'title': ('Meet our medical team', 'Conozca a nuestro equipo médico'),
     'body': ('Eleven physicians across ten specialties now see patients at OWMH, from general and laparoscopic surgery to pediatrics.',
              'Once médicos en diez especialidades atienden ahora en OWMH, desde cirugía general y laparoscópica hasta pediatría.'),
     'more': ('Surgery, orthopedics, anesthesiology, obstetrics and gynecology, urology, gastroenterology, internal medicine, radiology, pediatrics and general medicine.',
              'Cirugía, ortopedia, anestesiología, ginecología y obstetricia, urología, gastroenterología, medicina interna, radiología, pediatría y medicina general.'),
     'link': ('specialists.html', 'Meet the physicians', 'Conozca a los médicos')},
]

def news_card(n, compact=False, featured=False):
    cls = 'news-card reveal' + (' is-featured' if featured else '')
    if n['img']:
        media = ('<div class="news-media"><img src="' + n['img'] + '" alt="" width="' + n['w'] + '" height="' + n['h'] +
                 '" loading="lazy" style="object-position:' + n['pos'] + '"></div>')
    else:
        media = '<div class="news-media news-media-plain">' + icon(n['icon']) + '</div>'
    body = (media + '<div class="news-body"><div class="news-meta">' + tx(n['tag'][0], n['tag'][1], 'span', 'tag') +
            tx('Date to be confirmed', 'Fecha por confirmar', 'span', 'news-date') + '</div>' +
            tx(n['title'][0], n['title'][1], 'h3') + tx(n['body'][0], n['body'][1], 'p'))
    if not compact:
        body += tx(n['more'][0], n['more'][1], 'p', 'news-more')
    body += ('<span class="link-arrow">' + tx(n['link'][1], n['link'][2]) + icon('arrow-right', 'i i-sm') + '</span></div>')
    return '<a class="' + cls + '" id="news-' + n['id'] + '" href="' + n['link'][0] + '">' + body + '</a>'

# ------------------------------------------------------------------ home
home = '''
  <section class="hero" id="hero" aria-roledescription="carousel" aria-label="Orange Walk Multicare Hospital highlights" data-es-aria="Aspectos destacados de Orange Walk Multicare Hospital">
    <div class="slides">
      <article class="slide s-exterior is-active" role="group" aria-roledescription="slide" aria-label="1 of 3" data-es-aria="1 de 3">
        <picture class="slide-media">
          <source media="(max-aspect-ratio: 1/1)" srcset="assets/media/hero/exterior-mobile.webp" width="941" height="1672">
          <img src="assets/media/hero/exterior-desktop.webp" alt="Front of Orange Walk Multicare Hospital with its teal sign and covered entrance" data-es-alt="Fachada de Orange Walk Multicare Hospital con su letrero turquesa y entrada techada" width="1672" height="941" fetchpriority="high">
        </picture>
        <div class="slide-scrim"></div>
        <div class="wrap slide-copy">
          <span class="label" data-es="Orange Walk, norte de Belice">Orange Walk, Northern Belize</span>
          <h1 id="hero-title"><span data-es="Lo mejor en atención médica y quirúrgica, cerca de">The best in surgical and medical care, close to</span> <em data-es="usted.">home.</em></h1>
          <div class="hero-actions">
            <a class="btn btn-primary" href="appointment.html" data-book>''' + icon('calendar-check') + tx('Book a visit', 'Agendar visita') + '''</a>
            <a class="btn btn-glass" href="specialists.html">''' + icon('stethoscope') + tx('Find a specialist', 'Buscar un especialista') + '''</a>
          </div>
        </div>
      </article>
      <article class="slide s-ct" role="group" aria-roledescription="slide" aria-label="2 of 3" data-es-aria="2 de 3" aria-hidden="true">
        <picture class="slide-media">
          <source media="(max-aspect-ratio: 1/1)" srcset="assets/media/hero/ct-mobile.webp" width="1080" height="1920">
          <img src="assets/media/hero/ct-desktop.webp" alt="Patient lying on the table of the hospital's CT scanner" data-es-alt="Paciente en la camilla del tomógrafo del hospital" width="1672" height="941" loading="lazy">
        </picture>
        <div class="slide-scrim"></div>
        <div class="wrap slide-copy">
          <span class="label" data-es="Imagenología diagnóstica">Diagnostic imaging</span>
          <h2 data-es="Tomografía disponible para emergencias">CT scan now available for emergencies</h2>
          <p class="hero-lead tnum" data-es="De 8:00 a.m. a 5:00 p.m. Las imágenes pueden enviarse por WhatsApp o correo electrónico.">8:00 a.m. to 5:00 p.m. Images can be sent by WhatsApp or email.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="centers.html#imaging">''' + icon('scan-line') + tx('About CT imaging', 'Sobre la tomografía') + '''</a>
            <a class="btn btn-glass tnum" href="''' + TEL + '''">''' + icon('phone') + PHONE + '''</a>
          </div>
        </div>
      </article>
      <article class="slide s-team" role="group" aria-roledescription="slide" aria-label="3 of 3" data-es-aria="3 de 3" aria-hidden="true">
        <div class="slide-backdrop" style="background-image:url('assets/media/hero/team-desktop.webp')"></div>
        <picture class="slide-media">
          <source media="(max-aspect-ratio: 1/1)" srcset="assets/media/hero/team-mobile.webp" width="941" height="1672">
          <img src="assets/media/hero/team-desktop.webp" alt="Portraits of the hospital's eleven physicians with their names and specialties" data-es-alt="Retratos de los once médicos del hospital con sus nombres y especialidades" width="1672" height="941" loading="lazy">
        </picture>
        <div class="slide-scrim"></div>
        <div class="wrap slide-copy">
          <div>
            <span class="label" data-es="Nuestros especialistas">Meet our specialists</span>
            <h2 data-es="Once médicos. Diez especialidades. Un equipo.">Eleven physicians. Ten specialties. One team.</h2>
          </div>
          <div class="hero-actions">
            <a class="btn btn-primary" href="specialists.html">''' + icon('users') + tx('Meet the team', 'Conozca al equipo') + '''</a>
          </div>
        </div>
      </article>
      <article class="slide s-video" role="group" aria-roledescription="slide" aria-label="Hospital video" data-es-aria="Video del hospital" aria-hidden="true" data-video-slide hidden>
        <video class="slide-media" muted playsinline preload="none" poster="assets/media/hero/exterior-desktop.webp" tabindex="-1" aria-hidden="true">
          <source src="assets/media/hero-video.mp4" type="video/mp4">
        </video>
        <div class="slide-scrim"></div>
        <div class="wrap slide-copy">
          <span class="label" data-es="Nuestras instalaciones">Our facility</span>
          <h2 data-es="Conozca Orange Walk Multicare Hospital">A closer look at Orange Walk Multicare Hospital</h2>
        </div>
      </article>
    </div>

    <div class="hero-controls">
      <div class="wrap hero-controls-in">
        <div class="hero-dots" role="group" aria-label="Choose a slide" data-es-aria="Elegir diapositiva">
          <button type="button" class="hero-dot" aria-current="true" aria-label="Hospital" data-es-aria="Hospital"><span></span></button>
          <button type="button" class="hero-dot" aria-label="CT imaging" data-es-aria="Tomografía"><span></span></button>
          <button type="button" class="hero-dot" aria-label="Our physicians" data-es-aria="Nuestros médicos"><span></span></button>
          <button type="button" class="hero-dot" aria-label="Hospital video" data-es-aria="Video del hospital" hidden><span></span></button>
        </div>
        <div class="hero-btns">
          <button type="button" class="hero-btn hero-prev" aria-label="Previous slide" data-es-aria="Diapositiva anterior">''' + icon('chevron-left', 'i i-sm') + '''</button>
          <button type="button" class="hero-btn hero-pause" aria-label="Pause slideshow" data-es-aria="Pausar presentación">''' + icon('pause', 'i i-sm ic-pause') + icon('play', 'i i-sm ic-play') + '''</button>
          <button type="button" class="hero-btn hero-next" aria-label="Next slide" data-es-aria="Siguiente diapositiva">''' + icon('chevron-right', 'i i-sm') + '''</button>
        </div>
      </div>
    </div>
  </section>

  <section class="triage" aria-label="Quick actions" data-es-aria="Acciones rápidas">
    <div class="wrap">
      <div class="triage-bar">
        <a class="triage-item" href="appointment.html" data-book><span class="icon-well">''' + icon('calendar-check') + '''</span><span class="triage-txt">''' + tx('Book an appointment', 'Solicitar una cita', 'b') + tx('Online request, confirmed by phone', 'Solicitud en línea, confirmada por teléfono') + '''</span></a>
        <a class="triage-item" href="specialists.html"><span class="icon-well">''' + icon('stethoscope') + '''</span><span class="triage-txt">''' + tx('Find a specialist', 'Buscar un especialista', 'b') + tx('11 physicians, 10 specialties', '11 médicos, 10 especialidades') + '''</span></a>
        <a class="triage-item is-emergency" href="patients.html#emergency"><span class="icon-well">''' + icon('siren') + '''</span><span class="triage-txt">''' + tx('Emergency information', 'Información de emergencia', 'b') + tx('Call +501 675-2328', 'Llame al +501 675-2328') + '''</span></a>
        <a class="triage-item" href="''' + MAPS + '''" target="_blank" rel="noopener"><span class="icon-well">''' + icon('navigation') + '''</span><span class="triage-txt">''' + tx('Get directions', 'Cómo llegar', 'b') + tx('Mile 56.5 Philip Goldson Hwy', 'Milla 56.5, carretera Philip Goldson') + '''</span></a>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="centers-title">
    <div class="wrap">
      <div class="section-head-row reveal">
        <div class="section-head">
          <span class="label" data-es="Centros de excelencia">Centers of Excellence</span>
          <h2 id="centers-title" data-es="Cinco centros de atención bajo un mismo techo">Five centers of care under one roof</h2>
          <p data-es="Cada centro reúne a los especialistas, el equipo y el diagnóstico que necesita, para que la mayoría de las visitas se resuelvan en un solo lugar.">Each center brings together the specialists, equipment and diagnostics it needs, so most visits can be handled in one place.</p>
        </div>
        <a class="link-arrow" href="centers.html">''' + tx('Explore all centers', 'Ver todos los centros') + icon('arrow-right', 'i i-sm') + '''</a>
      </div>
      <div class="bento">''' + \
    tile('t-imaging', 'imaging', 'scan-line', CENTERS['imaging'],
         ('CT, X-ray, ultrasound and laboratory testing, with results shared directly with your physician.',
          'Tomografía, rayos X, ultrasonido y laboratorio, con resultados compartidos directamente con su médico.'),
         ['duarte'], ('Dr. Duarte, Radiologist', 'Dr. Duarte, Radiología'),
         img=('assets/media/ct-wide.webp', '1080', '700'),
         note=('CT available for emergencies, 8:00 a.m. to 5:00 p.m.', 'Tomografía disponible para emergencias, de 8:00 a.m. a 5:00 p.m.')) + \
    tile('t-surgery', 'surgery', 'scissors', CENTERS['surgery'],
         ('General, laparoscopic, orthopedic and urologic surgery, with anesthesiology on the team.',
          'Cirugía general, laparoscópica, ortopédica y urológica, con anestesiología en el equipo.'),
         ['rosita', 'chavez', 'simons', 'vanegas'], ('4 physicians', '4 médicos'),
         img=('assets/images/surgery-800.webp', '800', '593')) + \
    tile('t-emergency', 'emergency', 'siren', CENTERS['emergency'],
         ('Urgent care backed by on-site imaging, laboratory and surgery. If you can, call ahead on +501 675-2328.',
          'Atención urgente respaldada por imagenología, laboratorio y cirugía en el mismo lugar. Si puede, llame antes al +501 675-2328.'),
         [], None) + \
    tile('t-maternity', 'maternity', 'baby', CENTERS['maternity'],
         ('Obstetric and gynecological care, and two pediatricians for newborns, children and teens.',
          'Atención obstétrica y ginecológica, y dos pediatras para recién nacidos, niños y adolescentes.'),
         ['chi', 'samos', 'constanza'], ('3 physicians', '3 médicos')) + \
    tile('t-internal', 'internal', 'stethoscope', CENTERS['internal'],
         ('Internal medicine, gastroenterology and general practice for diagnosis and ongoing adult care.',
          'Medicina interna, gastroenterología y medicina general para el diagnóstico y el cuidado continuo de adultos.'),
         ['danger', 'pena', 'zuniga'], ('3 physicians', '3 médicos')) + '''
      </div>
    </div>
  </section>

  <section class="on-navy standards" aria-labelledby="standards-title">
    <div class="wrap standards-row">
      <div class="standards-intro reveal">
        <span class="label" data-es="Estándares de atención">Standards of care</span>
        <h2 id="standards-title" data-es="Pensado para el norte de Belice">Built for Northern Belize</h2>
      </div>
      <div class="standard reveal"><span class="icon-well icon-well-navy">''' + icon('users') + '''</span>''' + tx('11 physicians', '11 médicos', 'b') + tx('Across ten specialties, from surgery to pediatrics.', 'En diez especialidades, de cirugía a pediatría.') + '''</div>
      <div class="standard reveal"><span class="icon-well icon-well-navy">''' + icon('scan-line') + '''</span>''' + tx('On-site CT imaging', 'Tomografía en el hospital', 'b') + tx('Available for emergencies, with images sent by WhatsApp or email.', 'Disponible para emergencias, con imágenes enviadas por WhatsApp o correo.') + '''</div>
      <div class="standard reveal"><span class="icon-well icon-well-navy">''' + icon('file-check') + '''</span>''' + tx('NHI referrals accepted', 'Referencias del NHI aceptadas', 'b') + tx('For registered persons in the Orange Walk and Corozal districts.', 'Para personas registradas en los distritos de Orange Walk y Corozal.') + '''</div>
      <div class="standard reveal"><span class="icon-well icon-well-navy">''' + icon('languages') + '''</span>''' + tx('English and Spanish', 'Inglés y español', 'b') + tx('Patient information in both of Belize’s main languages.', 'Información para pacientes en los dos idiomas principales de Belice.') + '''</div>
      <div class="standard reveal"><span class="icon-well icon-well-navy">''' + icon('map-pin') + '''</span>''' + tx('Close to home', 'Cerca de usted', 'b') + tx('Mile 56.5 Philip Goldson Highway, Orange Walk.', 'Milla 56.5, carretera Philip Goldson, Orange Walk.') + '''</div>
    </div>
  </section>

  <section class="section section-white" aria-labelledby="docs-title">
    <div class="wrap">
      <div class="section-head-row reveal">
        <div class="section-head">
          <span class="label" data-es="Nuestros especialistas">Meet our specialists</span>
          <h2 id="docs-title" data-es="Los médicos detrás de su atención">The physicians behind your care</h2>
          <p data-es="Solicite una consulta directamente con cualquier médico. Nuestro equipo confirmará el horario con usted.">Request a consultation directly with any physician. Our team will confirm the time with you.</p>
        </div>
        <a class="link-arrow" href="specialists.html">''' + tx('View all 11 physicians', 'Ver los 11 médicos') + icon('arrow-right', 'i i-sm') + '''</a>
      </div>
      <div class="doc-grid">''' + ''.join(doc_card(k) for k in ['rosita', 'chavez', 'chi', 'duarte', 'constanza', 'danger']) + '''</div>
    </div>
  </section>

  <section class="section section-rule" aria-labelledby="visit-title">
    <div class="wrap journey-campus">
      <div class="reveal">
        <span class="label" data-es="Su visita">Your visit</span>
        <h2 id="visit-title" style="font-size:var(--fs-h2);margin-bottom:28px" data-es="De la primera llamada al seguimiento">From first call to follow-up</h2>
        <ol class="steps">
          <li><div>''' + tx('Choose a center or specialist', 'Elija un centro o especialista', 'h3') + tx('Browse our centers and physicians, or call and we will point you in the right direction.', 'Explore nuestros centros y médicos, o llame y le orientaremos.', 'p') + '''</div></li>
          <li><div>''' + tx('Request your appointment', 'Solicite su cita', 'h3') + tx('Send a request online or by phone. Our team confirms every request with you.', 'Envíe una solicitud en línea o por teléfono. Nuestro equipo confirma cada solicitud con usted.', 'p') + '''</div></li>
          <li><div>''' + tx('Prepare for your visit', 'Prepare su visita', 'h3') + tx('Bring identification, any referral and previous results related to your visit.', 'Traiga identificación, cualquier referencia y resultados anteriores relacionados con su visita.', 'p') + '''</div></li>
          <li><div>''' + tx('Receive your results', 'Reciba sus resultados', 'h3') + tx('Results are shared with you and your treating physician.', 'Los resultados se comparten con usted y con su médico tratante.', 'p') + '''</div></li>
        </ol>
      </div>
      <div class="campus reveal">
        <div class="campus-map" role="img" aria-label="Map showing the hospital on the Philip Goldson Highway" data-es-aria="Mapa con el hospital sobre la carretera Philip Goldson">
          <div class="campus-road"></div>
          <span class="campus-road-label">Philip Goldson Hwy</span>
          <div class="campus-pin"><span class="pin"><img src="assets/images/logo-160.webp" alt="" width="30" height="30"></span><span>Mile 56.5</span></div>
        </div>
        <div class="campus-body">
          <div class="campus-addr">
            <p>Orange Walk Multicare Hospital''' + tx('Mile 56.5 Philip Goldson Highway, Orange Walk, Belize', 'Milla 56.5, carretera Philip Goldson, Orange Walk, Belice', 'small') + '''</p>
            <a class="btn btn-ghost btn-sm" href="''' + MAPS + '''" target="_blank" rel="noopener">''' + icon('navigation', 'i i-sm') + tx('Get directions', 'Cómo llegar') + '''</a>
          </div>
          <div class="info-rows">
            <div class="info-row">''' + icon('clock') + '''<div>''' + tx('Visiting hours', 'Horario de visitas', 'b') + tx('Published here once confirmed.', 'Se publicará aquí una vez confirmado.') + '''<br>''' + tx('Awaiting hospital confirmation', 'Pendiente de confirmación del hospital', 'span', 'pending') + '''</div></div>
            <div class="info-row">''' + icon('shield-check') + '''<div>''' + tx('Insurance and billing', 'Seguros y facturación', 'b') + tx('NHI referrals accepted for registered persons in Orange Walk and Corozal. Other insurance and international billing details to follow.', 'Se aceptan referencias del NHI para personas registradas en Orange Walk y Corozal. Otros detalles de seguros y facturación internacional se publicarán más adelante.') + '''<br>''' + tx('Awaiting hospital confirmation', 'Pendiente de confirmación del hospital', 'span', 'pending') + '''</div></div>
            <div class="info-row">''' + icon('phone') + '''<div>''' + tx('Front desk', 'Recepción', 'b') + '''<span><a class="tnum" href="''' + TEL + '''">''' + PHONE + '''</a> · <a href="mailto:info@owmhospital.bz">info@owmhospital.bz</a></span></div></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section section-rule" aria-labelledby="news-title">
    <div class="wrap">
      <div class="section-head-row reveal">
        <div class="section-head">
          <span class="label" data-es="Novedades en OWMH">What's new at OWMH</span>
          <h2 id="news-title" data-es="Lo más reciente del hospital">The latest from the hospital</h2>
        </div>
        <a class="link-arrow" href="whats-new.html">''' + tx('All updates', 'Todas las novedades') + icon('arrow-right', 'i i-sm') + '''</a>
      </div>
      <div class="news-grid">''' + ''.join(news_card(n, compact=True) for n in NEWS) + '''</div>
    </div>
  </section>

  <section class="section" style="padding-top:0" aria-label="Book a visit" data-es-aria="Agendar visita">
    <div class="wrap">
      <div class="cta-band reveal">
        <div>
          <h2 data-es="Planee su visita a Orange Walk Multicare Hospital">Plan your visit to Orange Walk Multicare Hospital</h2>
          <p data-es="Envíe una solicitud de cita en menos de dos minutos. Nuestro equipo se comunicará con usted para confirmar.">Send an appointment request in under two minutes. Our team will contact you to confirm.</p>
        </div>
        <div class="hero-actions">
          <a class="btn btn-on-white" href="appointment.html" data-book>''' + icon('calendar-check') + tx('Book a visit', 'Agendar visita') + '''</a>
          <a class="btn btn-glass tnum" href="''' + TEL + '''">''' + icon('phone') + PHONE + '''</a>
        </div>
      </div>
    </div>
  </section>
'''
page('index.html', 'index.html',
     'Orange Walk Multicare Hospital | Surgical and Medical Care in Northern Belize',
     'Orange Walk Multicare Hospital | Atención médica y quirúrgica en el norte de Belice',
     'Orange Walk Multicare Hospital: eleven physicians, CT imaging and surgery at Mile 56.5 Philip Goldson Highway, Orange Walk, Belize.',
     'Orange Walk Multicare Hospital: once médicos, tomografía y cirugía en la Milla 56.5 de la carretera Philip Goldson, Orange Walk, Belice.',
     home)


# ------------------------------------------------------------------ what's new page
whats_new = """
  <section class="page-hero">
    <div class="wrap">
      <span class="label" data-es="Novedades en OWMH">What's new at OWMH</span>
      <h1 data-es="Novedades y anuncios">Updates and announcements</h1>
      <p data-es="Nuevos servicios, noticias del equipo y anuncios de Orange Walk Multicare Hospital.">New services, team news and announcements from Orange Walk Multicare Hospital.</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap">
      <div class="news-list">""" + news_card(NEWS[0], featured=True) + ''.join(news_card(n) for n in NEWS[1:]) + """</div>
    </div>
  </section>
  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="cta-band reveal">
        <div>
          <h2 data-es="Siga a OWMH en Facebook">Follow OWMH on Facebook</h2>
          <p data-es="Los anuncios más recientes se publican primero en la página de Facebook del hospital.">The hospital posts its newest announcements on Facebook first.</p>
        </div>
        <a class="btn btn-on-white" href=\"""" + FB + """\" target="_blank" rel="noopener">""" + FB_SVG + tx('Open Facebook page', 'Abrir página de Facebook') + """</a>
      </div>
    </div>
  </section>
"""
page('whats-new.html', 'whats-new.html',
     "What's New | Orange Walk Multicare Hospital", 'Novedades | Orange Walk Multicare Hospital',
     'The latest updates from Orange Walk Multicare Hospital: CT imaging for emergencies, NHI referrals and the medical team.',
     'Las novedades de Orange Walk Multicare Hospital: tomografía para emergencias, referencias del NHI y el equipo médico.',
     whats_new)

# ------------------------------------------------------------------ specialists page
filters = [('all', 'All physicians', 'Todos')] + [(k, CENTERS[k][0], CENTERS[k][1]) for k in ['surgery', 'imaging', 'maternity', 'internal']]
spec_body = '''
  <section class="page-hero">
    <div class="wrap">
      <span class="label" data-es="Especialistas">Specialists</span>
      <h1 data-es="Conozca a nuestros médicos">Meet our physicians</h1>
      <p data-es="Once médicos en diez especialidades. Elija un médico para solicitar una consulta; nuestro equipo confirma cada solicitud.">Eleven physicians across ten specialties. Choose a physician to request a consultation; our team confirms every request.</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap">
      <div class="filter-bar reveal" role="group" aria-label="Filter by center" data-es-aria="Filtrar por centro" data-filter-target="#doc-dir">''' + \
    ''.join('<button type="button" class="filter-btn" data-filter="' + k + '" aria-pressed="' + ('true' if k == 'all' else 'false') + '" data-es="' + E(es) + '">' + E(en) + '</button>' for k, en, es in filters) + '''</div>
      <div class="doc-grid" id="doc-dir">''' + ''.join(doc_card(d[0]) for d in DOCS) + '''</div>
      <p class="doc-note" data-es="Lista de médicos y especialidades según lo proporcionado por el hospital. Los idiomas y horarios de consulta se agregarán una vez confirmados.">Physician roster and specialties as supplied by the hospital. Languages spoken and clinic schedules will be added once confirmed.</p>
    </div>
  </section>
  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="cta-band reveal">
        <div>
          <h2 data-es="¿No sabe a quién consultar?">Not sure who to see?</h2>
          <p data-es="Envíe una solicitud general y nuestro equipo le orientará hacia el especialista indicado.">Send a general request and our team will guide you to the right specialist.</p>
        </div>
        <a class="btn btn-on-white" href="appointment.html" data-book data-center="general">''' + icon('calendar-check') + tx('Book a visit', 'Agendar visita') + '''</a>
      </div>
    </div>
  </section>
'''
page('specialists.html', 'specialists.html',
     'Specialists | Orange Walk Multicare Hospital', 'Especialistas | Orange Walk Multicare Hospital',
     'Meet the eleven physicians of Orange Walk Multicare Hospital and request a consultation.',
     'Conozca a los once médicos de Orange Walk Multicare Hospital y solicite una consulta.',
     spec_body)

# ------------------------------------------------------------------ centers page
def ticks(items):
    return '<ul class="tick-list">' + ''.join('<li>' + icon('check') + tx(en, es) + '</li>' for en, es in items) + '</ul>'

def block(cid, flip, media, label, desc, items, keys, action, note=None):
    cen, ces = CENTERS[cid]
    m = ('<div class="center-media reveal">' + media + '</div>') if media.startswith('<img') else media
    return ('<article class="center-block' + (' flip' if flip else '') + '" id="' + cid + '">' + m +
            '<div class="center-copy reveal">' + tx(label[0], label[1], 'span', 'label') +
            '<h2 data-es="' + E(ces) + '">' + E(cen) + '</h2>' + tx(desc[0], desc[1], 'p') + ticks(items) +
            ('<div class="chip-row">' + ''.join(doc_chip(k) for k in keys) + '</div>' if keys else '') +
            (tx(note[0], note[1], 'p', 'mini-note') if note else '') +
            '<div class="hero-actions" style="margin-top:24px">' + action + '</div></div></article>')

def book_btn(center, en, es):
    return '<a class="btn btn-primary" href="appointment.html" data-book data-center="' + center + '">' + icon('calendar-check') + tx(en, es) + '</a>'

centers_body = '''
  <section class="page-hero">
    <div class="wrap">
      <span class="label" data-es="Centros de excelencia">Centers of Excellence</span>
      <h1 data-es="Cinco centros de atención, un hospital">Five centers of care, one hospital</h1>
      <p data-es="Especialistas, diagnóstico y quirófano trabajando juntos sobre la carretera Philip Goldson. Elija un centro para ver sus servicios y médicos.">Specialists, diagnostics and surgery working together on the Philip Goldson Highway. Choose a center to see its services and physicians.</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap">''' + \
    block('imaging', False, '<img src="assets/media/ct-wide.webp" alt="CT scanner suite at Orange Walk Multicare Hospital" data-es-alt="Sala de tomografía de Orange Walk Multicare Hospital" width="1080" height="700" loading="lazy">',
          ('Diagnostics', 'Diagnóstico'),
          ('Imaging and laboratory services that give you and your physician answers without leaving Orange Walk.',
           'Servicios de imagen y laboratorio que le dan respuestas a usted y a su médico sin salir de Orange Walk.'),
          [('CT scan: available for emergencies, 8:00 a.m. to 5:00 p.m. Images may be sent through WhatsApp or email.', 'Tomografía: disponible para emergencias, de 8:00 a.m. a 5:00 p.m. Las imágenes pueden enviarse por WhatsApp o correo electrónico.'),
           ('X-ray for bones, chest and other common imaging needs.', 'Rayos X para huesos, tórax y otras necesidades comunes de imagen.'),
           ('Ultrasound, including prenatal and abdominal studies.', 'Ultrasonido, incluidos estudios prenatales y abdominales.'),
           ('On-site clinical laboratory testing.', 'Análisis clínicos en el propio hospital.')],
          ['duarte'], book_btn('imaging', 'Request an imaging appointment', 'Solicitar cita de imagenología'),
          note=('CT operating days and the image delivery process are subject to hospital confirmation.', 'Los días de operación de la tomografía y el proceso de envío de imágenes están sujetos a confirmación del hospital.')) + \
    block('surgery', True, '<img src="assets/images/surgery.webp" alt="Surgical team at work in the operating theatre" data-es-alt="Equipo quirúrgico trabajando en el quirófano" width="1284" height="952" loading="lazy">',
          ('Surgery', 'Cirugía'),
          ('Surgical care in a modern operating theatre, from consultation and assessment through recovery.',
           'Atención quirúrgica en un quirófano moderno, desde la consulta y la valoración hasta la recuperación.'),
          [('General and laparoscopic surgery', 'Cirugía general y laparoscópica'), ('Orthopedic surgery', 'Cirugía ortopédica'),
           ('Urologic surgery', 'Cirugía urológica'), ('Anesthesiology', 'Anestesiología')],
          ['rosita', 'chavez', 'simons', 'vanegas'], book_btn('surgery', 'Request a surgical consultation', 'Solicitar consulta quirúrgica')) + \
    block('emergency', False, '<div class="center-media is-plain reveal">' + icon('siren') + '</div>',
          ('Urgent care', 'Atención urgente'),
          ('Urgent care backed by imaging, laboratory and surgery in the same building. If you can, call ahead so the team knows you are coming.',
           'Atención urgente respaldada por imagenología, laboratorio y cirugía en el mismo edificio. Si puede, llame antes para que el equipo sepa que va en camino.'),
          [('Direct line: +501 675-2328', 'Línea directa: +501 675-2328'), ('On-site CT imaging for emergencies', 'Tomografía en el hospital para emergencias'),
           ('Access to surgical care when needed', 'Acceso a cirugía cuando se necesite')],
          [], '<a class="btn btn-emergency" href="' + TEL + '">' + icon('phone') + tx('Call +501 675-2328', 'Llamar al +501 675-2328') + '</a>',
          note=('Emergency department hours and scope are being confirmed with the hospital.', 'El horario y el alcance del servicio de emergencias se están confirmando con el hospital.')) + \
    block('maternity', True, '<img src="assets/images/ward.webp" alt="Prepared inpatient room with beds and monitoring equipment" data-es-alt="Habitación preparada con camas y equipo de monitoreo" width="1284" height="958" loading="lazy">',
          ('Families', 'Familias'),
          ('Care for women, newborns, children and teens, with an obstetrician-gynecologist and two pediatricians.',
           'Atención para mujeres, recién nacidos, niños y adolescentes, con ginecología y obstetricia y dos pediatras.'),
          [('Obstetrics and gynecology', 'Ginecología y obstetricia'), ('Pediatric care for newborns, children and teens', 'Pediatría para recién nacidos, niños y adolescentes'),
           ('Prenatal ultrasound through our imaging center', 'Ultrasonido prenatal en nuestro centro de imagenología')],
          ['chi', 'samos', 'constanza'], book_btn('maternity', 'Request an appointment', 'Solicitar una cita')) + \
    block('internal', False, '<img src="assets/images/lab.webp" alt="Laboratory bench with clinical testing equipment" data-es-alt="Mesa de laboratorio con equipo de análisis clínico" width="1284" height="837" loading="lazy">',
          ('Adult medicine', 'Medicina para adultos'),
          ('Diagnosis and ongoing care for adults, supported by our laboratory and imaging services.',
           'Diagnóstico y cuidado continuo para adultos, con el apoyo de nuestro laboratorio e imagenología.'),
          [('Internal medicine', 'Medicina interna'), ('Gastroenterology', 'Gastroenterología'), ('General medicine', 'Medicina general')],
          ['danger', 'pena', 'zuniga'], book_btn('internal', 'Request an appointment', 'Solicitar una cita')) + '''
    </div>
  </section>
'''
page('centers.html', 'centers.html',
     'Centers of Excellence | Orange Walk Multicare Hospital', 'Centros de excelencia | Orange Walk Multicare Hospital',
     'Diagnostic imaging, surgery, emergency care, maternity and pediatrics, and internal medicine at Orange Walk Multicare Hospital.',
     'Imagenología, cirugía, emergencias, maternidad y pediatría, y medicina interna en Orange Walk Multicare Hospital.',
     centers_body)

# ------------------------------------------------------------------ re-chrome existing pages
LINK_MAP = [
    ('services.html#ct', 'centers.html#imaging'), ('services.html#xray', 'centers.html#imaging'),
    ('services.html#ultrasound', 'centers.html#imaging'), ('services.html#laboratory', 'centers.html#imaging'),
    ('services.html#emergency', 'centers.html#emergency'), ('services.html#surgery', 'centers.html#surgery'),
    ('services.html#specialists', 'specialists.html'), ('"services.html"', '"centers.html"'),
]
ACTIVE = {'about.html': 'about.html', 'patients.html': 'patients.html', 'contact.html': 'contact.html',
          'gallery.html': None, 'insights.html': None, 'article-preparing-for-your-visit.html': None,
          'appointment.html': None, 'owm-ai.html': None}

for fname, active in ACTIVE.items():
    s = open(ROOT + fname, encoding='utf-8').read()
    title_en = re.search(r'<title data-es="([^"]*)">([^<]*)</title>', s)
    desc = re.search(r'<meta name="description" content="([^"]*)" data-es-content="([^"]*)">', s)
    main = s[s.index('<main id="main">') + len('<main id="main">'):s.index('</main>')]
    for a, b in LINK_MAP:
        main = main.replace(a, b)
    main = main.replace('href="appointment.html"', 'href="appointment.html" data-book') if fname != 'appointment.html' else main
    main = main.replace('data-book data-book', 'data-book')
    if fname == 'gallery.html':
        main = main.replace('class="filter-bar reveal"', 'class="filter-bar gallery-filters reveal"')
    if fname == 'patients.html':
        main = main.replace('<section class="section" style="padding-bottom:0">', '<section class="section" id="emergency" style="padding-bottom:0">', 1)
        extra = '''
  <section class="section section-white" id="visiting">
    <div class="wrap grid-2">
      <div class="card reveal"><div class="card-icon">''' + icon('clock') + '''</div>''' + tx('Visiting hours', 'Horario de visitas', 'h3') + tx('Visiting hours for each ward will be published here once confirmed by the hospital.', 'El horario de visitas de cada sala se publicará aquí una vez confirmado por el hospital.', 'p') + tx('Awaiting hospital confirmation', 'Pendiente de confirmación del hospital', 'span', 'pending') + '''</div>
      <div class="card reveal"><div class="card-icon">''' + icon('shield-check') + '''</div>''' + tx('Insurance and billing', 'Seguros y facturación', 'h3') + tx('NHI referrals are accepted for registered persons in the Orange Walk and Corozal districts. Details on other insurance and international billing will follow.', 'Se aceptan referencias del NHI para personas registradas en los distritos de Orange Walk y Corozal. Los detalles sobre otros seguros y facturación internacional se publicarán más adelante.', 'p') + tx('Awaiting hospital confirmation', 'Pendiente de confirmación del hospital', 'span', 'pending') + '''</div>
    </div>
  </section>
'''
        if 'id="visiting"' not in main:
            main = main.replace('  <section class="section" id="faq">', extra + '  <section class="section" id="faq">', 1)
    page(fname, active, html.unescape(title_en.group(2)), html.unescape(title_en.group(1)),
         html.unescape(desc.group(1)), html.unescape(desc.group(2)), main)

# services.html now points visitors to the Centers page
open(ROOT + 'services.html', 'w', encoding='utf-8').write('''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta http-equiv="refresh" content="0; url=centers.html">
<title>Centers of Excellence | Orange Walk Multicare Hospital</title>
</head>
<body><p><a href="centers.html">Services have moved to Centers of Excellence.</a></p></body>
</html>
''')
print('done')
