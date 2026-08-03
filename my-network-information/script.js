/**
 * ==========================================================================
 * MY NETWORK INFORMATION - JAVASCRIPT APP ENGINE
 * Beginner-friendly, well-commented JavaScript application code.
 * Handles IP API fetching, dynamic DOM rendering, Leaflet map setup,
 * canvas background particle effects, and interactive features.
 * ==========================================================================
 */

// Global State Variables
let currentNetworkData = null; // Stores fetched network object
let leafletMap = null;         // Holds Leaflet map instance
let leafletMarker = null;      // Holds Leaflet map pin marker
let liveClockInterval = null;  // Interval handle for the ticking destination clock

// API Endpoints for IP Geolocation Lookup
// Using primary and fallback endpoints for 100% reliable data fetching
const PRIMARY_API_URL = 'https://ipwho.is/';
const FALLBACK_API_1 = 'https://ipapi.co/json/';
const FALLBACK_API_2 = 'https://api.ipify.org?format=json';

/* ==========================================================================
   1. DOM INITIALIZATION & EVENT LISTENERS
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Background Interactive Particle Canvas
  initNetworkCanvas();

  // Initialize Scroll Animations
  initScrollAnimations();

  // Initialize Mobile Menu
  initMobileMenu();

  // Initial Auto-Fetch of Public IP Information
  fetchNetworkInformation();

  // Register Button Event Handlers
  const fetchBtn = document.getElementById('fetch-btn');
  if (fetchBtn) {
    fetchBtn.addEventListener('click', () => {
      fetchNetworkInformation();
    });
  }

  const copyIpBtn = document.getElementById('copy-ip-btn');
  if (copyIpBtn) {
    copyIpBtn.addEventListener('click', copyIpToClipboard);
  }

  const copyHeroIpBtn = document.getElementById('copy-hero-ip-btn');
  if (copyHeroIpBtn) {
    copyHeroIpBtn.addEventListener('click', copyIpToClipboard);
  }

  const copyAllBtn = document.getElementById('copy-all-btn');
  if (copyAllBtn) {
    copyAllBtn.addEventListener('click', copyFullReportToClipboard);
  }

  const searchForm = document.getElementById('ip-search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const ipInput = document.getElementById('ip-search-input');
      if (ipInput && ipInput.value.trim()) {
        fetchNetworkInformation(ipInput.value.trim());
      }
    });
  }

  // Populate Local Browser Diagnostics
  updateBrowserDiagnostics();

  // Listen for Browser Online/Offline Events
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
});

/* ==========================================================================
   2. NETWORK INFORMATION FETCHING & API HANDLING
   ========================================================================== */

/**
 * Fetches network information from public IP geolocation API.
 * @param {string|null} targetIp - Optional custom IP address to look up.
 */
async function fetchNetworkInformation(targetIp = null) {
  const loadingBox = document.getElementById('loading-box');
  const errorBox = document.getElementById('error-box');
  const dashboardGrid = document.getElementById('dashboard-grid');
  const mapSection = document.getElementById('map-section');
  const refreshIcon = document.getElementById('refresh-icon');

  // Show Loading Spinner & Hide Grid/Error
  if (loadingBox) loadingBox.style.display = 'flex';
  if (errorBox) errorBox.style.display = 'none';
  if (dashboardGrid) dashboardGrid.style.opacity = '0.4';
  if (mapSection) mapSection.style.opacity = '0.4';
  if (refreshIcon) refreshIcon.classList.add('fa-spin');

  let data = null;
  let fetchError = null;

  try {
    // Determine API Endpoint based on target IP
    const url = targetIp 
      ? `https://ipwho.is/${encodeURIComponent(targetIp)}` 
      : PRIMARY_API_URL;

    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    const result = await response.json();

    // Check if API returned success
    if (result.success === false) {
      throw new Error(result.message || 'Invalid IP address or lookup failed.');
    }

    data = formatIpWhoIsResponse(result);
  } catch (err) {
    console.warn('Primary API failed, attempting fallback API...', err);
    fetchError = err;

    // Fallback Fetch Strategy
    try {
      const fallbackUrl = targetIp
        ? `https://ipapi.co/${encodeURIComponent(targetIp)}/json/`
        : FALLBACK_API_1;
      
      const response = await fetch(fallbackUrl);
      if (!response.ok) throw new Error('Fallback API request failed');
      const result = await response.json();

      if (result.error) throw new Error(result.reason || 'IP lookup failed');
      data = formatIpApiCoResponse(result);
    } catch (fallbackErr) {
      console.error('All IP API attempts failed:', fallbackErr);
      fetchError = fallbackErr;
    }
  }

  // Hide Loading Spinner & Stop Icon Animation
  if (loadingBox) loadingBox.style.display = 'none';
  if (refreshIcon) refreshIcon.classList.remove('fa-spin');

  if (data) {
    // Store current dataset globally
    currentNetworkData = data;

    // Render Data to Dashboard Cards
    renderDashboardData(data);

    // Initialize or Update Leaflet Map Location
    if (data.latitude && data.longitude) {
      renderMap(data.latitude, data.longitude, `${data.city}, ${data.country}`);
    }

    if (dashboardGrid) dashboardGrid.style.opacity = '1';
    if (mapSection) mapSection.style.opacity = '1';

    // Update Timestamp
    const lastUpdated = document.getElementById('last-updated');
    if (lastUpdated) {
      const now = new Date();
      lastUpdated.innerHTML = `<i class="fa-regular fa-clock"></i> Updated ${now.toLocaleTimeString()}`;
    }

    showToast('Network information updated successfully!');
  } else {
    // Show Error Container
    if (errorBox) errorBox.style.display = 'flex';
    const errorMsg = document.getElementById('error-message');
    if (errorMsg) {
      errorMsg.textContent = fetchError ? fetchError.message : 'Failed to retrieve network details. Please check your internet connection.';
    }
  }
}

/**
 * Normalizes ipwho.is response into standard object format
 */
function formatIpWhoIsResponse(res) {
  return {
    ip: res.ip || 'Unknown',
    ipType: res.type || 'IPv4',
    city: res.city || 'N/A',
    region: res.region || res.region_code || 'N/A',
    country: res.country || 'N/A',
    countryCode: res.country_code || '',
    flag: res.flag?.emoji || '🌐',
    postal: res.postal || 'N/A',
    latitude: res.latitude || 0,
    longitude: res.longitude || 0,
    timezone: res.timezone?.id || 'UTC',
    utcOffset: res.timezone?.utc || 'N/A',
    currentTime: res.timezone?.current_time || '',
    isp: res.connection?.isp || 'N/A',
    org: res.connection?.org || res.connection?.domain || 'N/A',
    asn: res.connection?.asn ? `AS${res.connection.asn}` : 'N/A',
    currency: res.currency?.code ? `${res.currency.name} (${res.currency.symbol || res.currency.code})` : 'N/A'
  };
}

/**
 * Normalizes ipapi.co response into standard object format
 */
function formatIpApiCoResponse(res) {
  return {
    ip: res.ip || 'Unknown',
    ipType: res.version || 'IPv4',
    city: res.city || 'N/A',
    region: res.region || 'N/A',
    country: res.country_name || 'N/A',
    countryCode: res.country_code || '',
    flag: '🌐',
    postal: res.postal || 'N/A',
    latitude: res.latitude || 0,
    longitude: res.longitude || 0,
    timezone: res.timezone || 'UTC',
    utcOffset: res.utc_offset || 'N/A',
    currentTime: '',
    isp: res.org || res.asn || 'N/A',
    org: res.org || 'N/A',
    asn: res.asn || 'N/A',
    currency: res.currency ? res.currency : 'N/A'
  };
}

/* ==========================================================================
   3. DOM RENDERING & UI UPDATES
   ========================================================================== */

/**
 * Renders the parsed network data onto dashboard HTML elements
 */
function renderDashboardData(data) {
  // Update Hero IP Spotlight Card
  setTextContent('ip-address', data.ip);
  setTextContent('ip-version-badge', data.ipType);
  setTextContent('ip-isp-preview', `${data.isp} • ${data.city}, ${data.country}`);

  // Update Location Details
  setTextContent('city', data.city);
  setTextContent('region', data.region);
  setTextContent('country', `${data.country} ${data.flag}`);
  setTextContent('postal', data.postal);

  // Update Provider & Routing Details
  setTextContent('isp', data.isp);
  setTextContent('org', data.org);
  setTextContent('asn', data.asn);

  // Update Coordinates
  setTextContent('latitude', `${data.latitude}°`);
  setTextContent('longitude', `${data.longitude}°`);

  // Update Timezone Details
  setTextContent('timezone', data.timezone);
  setTextContent('utc-offset', data.utcOffset);
  setTextContent('currency', data.currency);

  // Start Destination Clock
  startLiveClock(data.timezone);
}

/**
 * Utility helper to safely set text content of an element by ID
 */
function setTextContent(elementId, text) {
  const elem = document.getElementById(elementId);
  if (elem) {
    elem.textContent = text || 'N/A';
  }
}

/**
 * Starts live destination timezone ticking clock
 */
function startLiveClock(timezoneStr) {
  if (liveClockInterval) clearInterval(liveClockInterval);

  const updateClock = () => {
    try {
      const now = new Date();
      const timeFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezoneStr,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
      setTextContent('local-time', timeFormatter.format(now));
    } catch (e) {
      setTextContent('local-time', new Date().toLocaleTimeString());
    }
  };

  updateClock();
  liveClockInterval = setInterval(updateClock, 1000);
}

/**
 * Populates local browser, OS, and client connection details
 */
function updateBrowserDiagnostics() {
  // Browser & OS Detection
  const ua = navigator.userAgent;
  let os = 'Unknown OS';
  if (ua.includes('Win')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  let browser = 'Unknown Browser';
  if (ua.includes('Chrome')) browser = 'Chrome';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Edg')) browser = 'Edge';

  setTextContent('browser-info', `${browser} on ${os}`);
  setTextContent('screen-res', `${window.screen.width} × ${window.screen.height}`);

  // Network Connection Type (Network Information API)
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (connection) {
    const connType = connection.effectiveType ? connection.effectiveType.toUpperCase() : 'Standard WiFi/Ethernet';
    const downlink = connection.downlink ? ` (~${connection.downlink} Mbps)` : '';
    setTextContent('connection-type', `${connType}${downlink}`);
  } else {
    setTextContent('connection-type', 'Standard Broadband');
  }

  updateOnlineStatus();
}

/**
 * Updates online / offline status indicator badge
 */
function updateOnlineStatus() {
  const isOnline = navigator.onLine;
  const statusElem = document.getElementById('online-status');
  const statusIndicator = document.getElementById('nav-status');

  if (statusElem) {
    statusElem.textContent = isOnline ? '🟢 Connected (Online)' : '🔴 Disconnected (Offline)';
    statusElem.style.color = isOnline ? 'var(--accent-emerald)' : 'var(--accent-rose)';
  }

  if (statusIndicator) {
    statusIndicator.innerHTML = isOnline 
      ? '<span class="status-dot"></span> Online' 
      : '<span class="status-dot" style="background:var(--accent-rose)"></span> Offline';
  }
}

/* ==========================================================================
   4. LEAFLET INTERACTIVE MAP INTEGRATION
   ========================================================================== */

/**
 * Initializes or re-centers Leaflet map at specified coordinates
 */
function renderMap(lat, lng, popupText) {
  const mapContainer = document.getElementById('map');
  if (!mapContainer || typeof L === 'undefined') return;

  // If map already initialized, re-center view
  if (leafletMap) {
    leafletMap.setView([lat, lng], 11);
    if (leafletMarker) {
      leafletMarker.setLatLng([lat, lng]);
      leafletMarker.bindPopup(`<b>Approximate Location</b><br>${popupText}`).openPopup();
    }
    return;
  }

  // Create new Leaflet map instance
  leafletMap = L.map('map', {
    center: [lat, lng],
    zoom: 11,
    zoomControl: true,
    scrollWheelZoom: false
  });

  // Dark-themed Map Tiles from CartoDB Dark Matter
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 19
  }).addTo(leafletMap);

  // Custom Neon Marker Icon
  const customIcon = L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="
      width: 24px; 
      height: 24px; 
      background: #06b6d4; 
      border: 3px solid #ffffff; 
      border-radius: 50%; 
      box-shadow: 0 0 20px #06b6d4;
    "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  leafletMarker = L.marker([lat, lng], { icon: customIcon }).addTo(leafletMap);
  leafletMarker.bindPopup(`<b>Approximate Geolocation</b><br>${popupText}`).openPopup();
}

/* ==========================================================================
   5. CLIPBOARD & UTILITY FUNCTIONS
   ========================================================================== */

/**
 * Copies IP address to user clipboard and shows toast feedback
 */
function copyIpToClipboard() {
  if (!currentNetworkData || !currentNetworkData.ip) {
    showToast('No IP address available to copy.');
    return;
  }

  navigator.clipboard.writeText(currentNetworkData.ip).then(() => {
    showToast(`Copied IP: ${currentNetworkData.ip}`);
  }).catch(() => {
    showToast('Failed to copy to clipboard.');
  });
}

/**
 * Copies entire network report as formatted plain text
 */
function copyFullReportToClipboard() {
  if (!currentNetworkData) {
    showToast('No network data loaded yet.');
    return;
  }

  const d = currentNetworkData;
  const report = `--- MY NETWORK INFORMATION REPORT ---
IP Address: ${d.ip} (${d.ipType})
Location: ${d.city}, ${d.region}, ${d.country}
Postal Code: ${d.postal}
Coordinates: ${d.latitude}, ${d.longitude}
ISP: ${d.isp}
Organization: ${d.org}
ASN: ${d.asn}
Timezone: ${d.timezone} (${d.utcOffset})
Report Generated: ${new Date().toLocaleString()}
------------------------------------`;

  navigator.clipboard.writeText(report).then(() => {
    showToast('Full network report copied to clipboard!');
  }).catch(() => {
    showToast('Failed to copy report.');
  });
}

/**
 * Displays floating notification toast
 */
function showToast(message) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-msg');

  if (toast && toastMsg) {
    toastMsg.textContent = message;
    toast.classList.remove('hidden');

    setTimeout(() => {
      toast.classList.add('hidden');
    }, 3200);
  }
}

/* ==========================================================================
   6. INTERACTIVE BACKGROUND PARTICLE CANVAS
   ========================================================================== */

function initNetworkCanvas() {
  const canvas = document.getElementById('network-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // Particle Node Array
  const particles = [];
  const particleCount = Math.min(Math.floor(width / 18), 70);

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8,
      radius: Math.random() * 2 + 1.5
    });
  }

  // Animation Loop
  function draw() {
    ctx.clearRect(0, 0, width, height);

    // Draw connecting node lines
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 140) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(6, 182, 212, ${1 - dist / 140 * 0.85})`;
          ctx.lineWidth = 0.6;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }

    // Render particle dots
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.7)';
      ctx.fill();

      // Move particle
      p.x += p.vx;
      p.y += p.vy;

      // Bounce off boundaries
      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;
    }

    requestAnimationFrame(draw);
  }

  draw();
}

/* ==========================================================================
   7. NAVIGATION & SCROLL ANIMATIONS
   ========================================================================== */

function initMobileMenu() {
  const toggleBtn = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');

  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener('click', () => {
      navMenu.classList.toggle('open');
      const icon = toggleBtn.querySelector('i');
      if (icon) {
        icon.classList.toggle('fa-bars');
        icon.classList.toggle('fa-xmark');
      }
    });

    // Close menu when clicking a link
    navMenu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
        const icon = toggleBtn.querySelector('i');
        if (icon) {
          icon.classList.add('fa-bars');
          icon.classList.remove('fa-xmark');
        }
      });
    });
  }
}

function initScrollAnimations() {
  // Active Navigation Link Highlighting on Scroll
  const sections = document.querySelectorAll('section');
  const navLinks = document.querySelectorAll('.nav-link');

  window.addEventListener('scroll', () => {
    let currentSection = '';

    sections.forEach(section => {
      const sectionTop = section.offsetTop - 120;
      if (window.scrollY >= sectionTop) {
        currentSection = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentSection}`) {
        link.classList.add('active');
      }
    });
  });

  // IntersectionObserver Fade-in Effects
  const observerOptions = {
    threshold: 0.15
  };

  const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, observerOptions);

  document.querySelectorAll('.fade-in-element').forEach(elem => {
    fadeObserver.observe(elem);
  });
}
