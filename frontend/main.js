/* =============================================
    Smart Concert & Event Management System
    Main JavaScript
   ============================================= */

'use strict';

// ---- DOM Ready ----
document.addEventListener('DOMContentLoaded', () => {
  initParticleCanvas();
  initNavbar();
  initScrollReveal();
  initCounters();
  initNewsletterForm();
  initEventFiltering();
  
  // Render live events if container exists
  if (document.getElementById('events-container')) {
    initEventManager();
  }
});

/* =============================================
    PARTICLE ANIMATION
   ============================================= */
function initParticleCanvas() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const particleCount = 50;

  class Particle {
    constructor() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.size = Math.random() * 3 + 1;
      this.speedX = (Math.random() - 0.5) * 2;
      this.speedY = (Math.random() - 0.5) * 2;
      this.opacity = Math.random() * 0.5 + 0.2;
      this.life = 1;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      this.life -= 0.01;
      this.opacity = this.life * (Math.random() * 0.5 + 0.2);

      // Wrap around screen
      if (this.x > canvas.width) this.x = 0;
      if (this.x < 0) this.x = canvas.width;
      if (this.y > canvas.height) this.y = 0;
      if (this.y < 0) this.y = canvas.height;
    }

    draw() {
      ctx.fillStyle = `rgba(255, 0, 110, ${this.opacity})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();

      // Draw connecting lines to nearby particles
      particles.forEach(particle => {
        const dx = this.x - particle.x;
        const dy = this.y - particle.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 100) {
          ctx.strokeStyle = `rgba(0, 245, 255, ${(1 - distance / 100) * this.opacity * 0.5})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(this.x, this.y);
          ctx.lineTo(particle.x, particle.y);
          ctx.stroke();
        }
      });
    }
  }

  // Initialize particles
  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach((particle, index) => {
      particle.update();
      particle.draw();

      // Respawn dead particles
      if (particle.life <= 0) {
        particles[index] = new Particle();
      }
    });

    requestAnimationFrame(animate);
  }

  // Handle window resize
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });

  animate();
}

/* =============================================
    NAVBAR & SCROLL
   ============================================= */
function initNavbar() {
  const navbar = document.getElementById('mainNavbar');
  if (!navbar) return;

  const onScroll = () => {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  };
  
  window.addEventListener('scroll', onScroll);
  onScroll(); // initial check
}

function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal');
  if (!reveals.length) return;
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  reveals.forEach(el => observer.observe(el));
}

function initCounters() {
  const nums = document.querySelectorAll('.stat-number');
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateValue(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  
  nums.forEach(n => observer.observe(n));
}

function animateValue(obj) {
  let startTimestamp = null;
  const duration = 2000;
  const target = parseInt(obj.getAttribute('data-count'), 10);
  const suffix = obj.getAttribute('data-suffix') || '';
  
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    const easeOutStr = 1 - Math.pow(1 - progress, 3);
    obj.innerHTML = Math.floor(easeOutStr * target) + suffix;
    if (progress < 1) {
      window.requestAnimationFrame(step);
    } else {
      obj.innerHTML = target + suffix;
    }
  };
  window.requestAnimationFrame(step);
}

function initNewsletterForm() {
  const form = document.getElementById('newsletterForm');
  if(form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      alert("Thanks for subscribing!");
      form.reset();
    });
  }
}

/* =============================================
    EVENT FILTERING (Featured Cards)
   ============================================= */
function initEventFiltering() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const eventCards = document.querySelectorAll('.event-card-featured');

  if (!filterBtns.length || !eventCards.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedFilter = btn.getAttribute('data-filter');

      // Update active button
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Filter cards
      eventCards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');

        if (selectedFilter === 'all' || cardCategory === selectedFilter) {
          card.classList.remove('hidden');
          card.classList.add('visible');
        } else {
          card.classList.add('hidden');
          card.classList.remove('visible');
        }
      });
    });
  });
}

/* =============================================
    EVENTS MANAGER (Connected to Node.js / MySQL API)
   ============================================= */
function initEventManager() {
  const container = document.getElementById('events-container');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const filterBtns = document.querySelectorAll('.ev-filter-btn');
  const paginationWrap = document.querySelector('.pagination-wrap');
  const resultsCount = document.getElementById('resultsCount');
  
  if (!container) return;

  // State
  let state = {
    filter: 'all',          
    search: '',             
    sort: 'date',           
    currentPage: 1,
    itemsPerPage: 3         
  };

  // Keep a global reference for the events we pull from MySQL
  let fetchedEvents = [];

  // 1. Fetch live data from your Express Backend
  async function loadInitialData() {
    try {
      const response = await fetch('http://localhost:5000/api/events');
      const data = await response.json();
      
      // ADDED: Map MySQL columns to layout expected keys dynamically based on description tags
      fetchedEvents = data.map(ev => {
        const desc = (ev.description || "").toLowerCase();
        let assignedCategory = "Concert"; // Default fallback
        let icon = "🎸";
        let gradient = "linear-gradient(135deg, #2a0845, #6441a5)";

        // Dynamic category matching matches your text values inserted via SQL
        if (desc.includes("festival")) {
          assignedCategory = "Festival";
          icon = "🎪";
          gradient = "linear-gradient(135deg, #0f2027, #2c5364)";
        } else if (desc.includes("jazz")) {
          assignedCategory = "Jazz";
          icon = "🎷";
          gradient = "linear-gradient(135deg, #4b1248, #f0c27b)";
        } else if (desc.includes("edm")) {
          assignedCategory = "EDM";
          icon = "🎛️";
          gradient = "linear-gradient(135deg, #1f1c2c, #928dab)";
        }

        return {
          id: ev.id,
          name: ev.title, 
          venue: ev.description || "Main Arena", 
          dateStr: "May 2026", 
          dateObj: new Date(), 
          price: parseFloat(ev.price),
          imgPlaceholder: icon, 
          category: assignedCategory, 
          gradient: gradient
        };
      });

      // Run initial filter and card render
      update();
    } catch (error) {
      console.error("Database connection dropped:", error);
      container.innerHTML = `<div class="col-12 text-center py-5 text-danger">Failed to connect to backend server.</div>`;
    }
  }

  function update() {
    // 2. Filter by category using fetched MySQL data
    let filtered = fetchedEvents.filter(ev => {
      if (state.filter !== 'all' && ev.category.toLowerCase() !== state.filter.toLowerCase()) {
        return false;
      }
      return true;
    });

    // 3. Filter by search (name & venue)
    if (state.search.trim()) {
      const q = state.search.toLowerCase();
      filtered = filtered.filter(ev => 
        ev.name.toLowerCase().includes(q) || 
        ev.venue.toLowerCase().includes(q)
      );
    }

    // 4. Sort
    filtered.sort((a, b) => {
      if (state.sort === 'date') return a.dateObj - b.dateObj;
      if (state.sort === 'price-asc') return a.price - b.price;
      if (state.sort === 'price-desc') return b.price - a.price;
      if (state.sort === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

    // 5. Paginate
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / state.itemsPerPage);
    if(state.currentPage > totalPages && totalPages > 0) state.currentPage = totalPages;
    if(state.currentPage < 1) state.currentPage = 1;
    
    const startIndex = (state.currentPage - 1) * state.itemsPerPage;
    const paginatedEvents = filtered.slice(startIndex, startIndex + state.itemsPerPage);

    renderCards(paginatedEvents, totalItems);
    renderPagination(totalPages);
  }

  function renderCards(events, totalCount) {
    if (resultsCount) {
      resultsCount.innerHTML = `Showing <b>${totalCount}</b> events matching your criteria`;
    }

    if (events.length === 0) {
      container.innerHTML = `<div class="col-12 text-center py-5 text-muted">No events found matching your criteria.</div>`;
      return;
    }

    let html = '';
    events.forEach(ev => {
      html += `
        <div class="col-sm-6 col-lg-4">
          <div class="event-card">
            <div class="event-thumb">
              <div class="event-thumb-bg" style="background: ${ev.gradient}; font-size: 3.5rem;">${ev.imgPlaceholder}</div>
              <div class="event-category-badge">${ev.category}</div>
              <button class="event-wishlist-btn" onclick="this.classList.toggle('active')"><i class="bi bi-heart"></i></button>
            </div>
            
            <div class="event-body">
              <div class="event-date-row"><i class="bi bi-calendar-event"></i> ${ev.dateStr}</div>
              <h3 class="event-title">${ev.name}</h3>
              <div class="event-location"><i class="bi bi-geo-alt-fill text-accent"></i> ${ev.venue}</div>
            </div>
            
            <div class="event-footer">
              <div class="event-price">$${ev.price.toFixed(2)} <span class="orig" style="font-size:0.75rem;">from</span></div>
              <a href="booking.html?eventId=${ev.id}" class="btn-get-tickets text-decoration-none text-center">Book Now</a>
            </div>
          </div>
        </div>
      `;
    });
    container.innerHTML = html;
  }

  function renderPagination(totalPages) {
    if (!paginationWrap) return;
    
    if (totalPages <= 1) {
      paginationWrap.innerHTML = '';
      return;
    }

    let html = '';
    for(let i = 1; i <= totalPages; i++) {
      const activeClass = i === state.currentPage ? 'active' : '';
      html += `<button class="page-btn ${activeClass}" data-page="${i}" aria-label="Page ${i}">${i}</button>`;
    }
    
    if(state.currentPage < totalPages) {
      html += `<button class="page-btn" data-page="${state.currentPage + 1}" aria-label="Next page"><i class="bi bi-chevron-right"></i></button>`;
    }
    
    paginationWrap.innerHTML = html;
    
    const pageBtns = paginationWrap.querySelectorAll('.page-btn');
    pageBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.getAttribute('data-page'));
        if(!isNaN(p)) {
          state.currentPage = p;
          update();
          window.scrollTo({ top: document.querySelector('.events-toolbar').offsetTop - 20, behavior: 'smooth' });
        }
      });
    });
  }

  // Bind Listeners
  if (filterBtns) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.filter = btn.getAttribute('data-filter');
        state.currentPage = 1;
        update();
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      state.currentPage = 1;
      update();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      state.currentPage = 1;
      update();
    });
  }

  // Fire network request on load
  loadInitialData();
}