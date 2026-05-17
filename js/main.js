/* =============================================
   Smart Concert & Event Management System
   Main JavaScript
   ============================================= */

'use strict';

// ---- DOM Ready ----
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initScrollReveal();
  initCounters();
  initNewsletterForm();
  
  // Render dummy events if container exists
  if (document.getElementById('events-container')) {
    initEventManager();
  }
});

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
    // easing out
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
   EVENTS MANAGER (Features: Filter, Search, Sort, Pagination)
   ============================================= */
function initEventManager() {
  const container = document.getElementById('events-container');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const filterBtns = document.querySelectorAll('.ev-filter-btn');
  const paginationWrap = document.querySelector('.pagination-wrap');
  const resultsCount = document.getElementById('resultsCount');
  
  if (!container) return;

  // Extended dummy data for pagination testing
  const dummyEvents = [
    { id: "ev1", name: "Neon Pulse World Tour", venue: "Madison Square Garden, NY", dateStr: "May 17, 2026", dateObj: new Date('2026-05-17T20:00:00'), price: 89.00, imgPlaceholder: "🎸", category: "Concert", gradient: "linear-gradient(135deg, #2a0845, #6441a5)" },
    { id: "ev2", name: "SoundWave Music Festival", venue: "LA Coliseum, California", dateStr: "Jun 5-7, 2026", dateObj: new Date('2026-06-05T12:00:00'), price: 149.00, imgPlaceholder: "🎪", category: "Festival", gradient: "linear-gradient(135deg, #0f2027, #2c5364)" },
    { id: "ev3", name: "EDM Galaxy - Ultra Miami", venue: "Bayfront Park, Miami", dateStr: "Jun 20, 2026", dateObj: new Date('2026-06-20T22:00:00'), price: 75.00, imgPlaceholder: "🎛️", category: "EDM", gradient: "linear-gradient(135deg, #1f1c2c, #928dab)" },
    { id: "ev4", name: "Jazz Nights: Miles Davis Tribute", venue: "Blue Note Chicago", dateStr: "Jun 12, 2026", dateObj: new Date('2026-06-12T19:30:00'), price: 55.00, imgPlaceholder: "🎷", category: "Jazz", gradient: "linear-gradient(135deg, #4b1248, #f0c27b)" },
    { id: "ev5", name: "Beethoven's 9th Symphony", venue: "Carnegie Hall, NY", dateStr: "Jul 9, 2026", dateObj: new Date('2026-07-09T18:00:00'), price: 120.00, imgPlaceholder: "🎻", category: "Classical", gradient: "linear-gradient(135deg, #114357, #f29492)" },
    { id: "ev6", name: "Rock Legends: Independence Jam", venue: "Red Rocks Amphitheatre, CO", dateStr: "Jul 4, 2026", dateObj: new Date('2026-07-04T21:00:00'), price: 95.00, imgPlaceholder: "🎤", category: "Concert", gradient: "linear-gradient(135deg, #430410, #100443)" },
    { id: "ev7", name: "Indie Bloom Fest", venue: "Zilker Park, Austin TX", dateStr: "Jul 22-24, 2026", dateObj: new Date('2026-07-22T12:00:00'), price: 195.00, imgPlaceholder: "🌟", category: "Festival", gradient: "linear-gradient(135deg, #0d1a40, #1a400d)" },
    { id: "ev8", name: "Jazz Under the Stars", venue: "Central Park, NY", dateStr: "Aug 15, 2026", dateObj: new Date('2026-08-15T20:00:00'), price: 45.00, imgPlaceholder: "🌙", category: "Jazz", gradient: "linear-gradient(135deg, #2d0a1a, #0a1a2d)" }
  ];

  // State
  let state = {
    filter: 'all',          
    search: '',             
    sort: 'date',           
    currentPage: 1,
    itemsPerPage: 3         
  };

  function update() {
    // 1. Filter by category
    let filtered = dummyEvents.filter(ev => {
      if (state.filter !== 'all' && ev.category.toLowerCase() !== state.filter.toLowerCase()) {
        return false;
      }
      return true;
    });

    // 2. Filter by search (name & venue)
    if (state.search.trim()) {
      const q = state.search.toLowerCase();
      filtered = filtered.filter(ev => 
        ev.name.toLowerCase().includes(q) || 
        ev.venue.toLowerCase().includes(q)
      );
    }

    // 3. Sort
    filtered.sort((a, b) => {
      if (state.sort === 'date') return a.dateObj - b.dateObj;
      if (state.sort === 'price-asc') return a.price - b.price;
      if (state.sort === 'price-desc') return b.price - a.price;
      if (state.sort === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

    // 4. Paginate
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
              <a href="booking.html" class="btn-get-tickets text-decoration-none text-center">Book Now</a>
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
    
    // Next arrow
    if(state.currentPage < totalPages) {
      html += `<button class="page-btn" data-page="${state.currentPage + 1}" aria-label="Next page"><i class="bi bi-chevron-right"></i></button>`;
    }
    
    paginationWrap.innerHTML = html;
    
    // Attach listeners to new pagination buttons
    const pageBtns = paginationWrap.querySelectorAll('.page-btn');
    pageBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.getAttribute('data-page'));
        if(!isNaN(p)) {
          state.currentPage = p;
          update();
          // scroll up slightly for better UX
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

  // Initial render
  update();
}
