const API_KEY = '484df581042c3faf17f670f876837ae5'; // ← Replace with your key!
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';

// DOM Elements
const moviesGrid = document.getElementById('moviesGrid');
const loading = document.getElementById('loading');
const errorDiv = document.getElementById('error');
const pageTitle = document.getElementById('pageTitle');
const modal = document.getElementById('movieModal');                                                                      
const modalBody = document.getElementById('modalBody');

// Watchlist (using LocalStorage)
let watchlist = JSON.parse(localStorage.getItem('watchlist')) || [];

// Helper: Show loading
function showLoading() {
  loading.classList.remove('hidden');
  moviesGrid.innerHTML = '';
  errorDiv.classList.add('hidden');
}

// Helper: Hide loading
function hideLoading() {
  loading.classList.add('hidden');
}

// Helper: Show error
function showError(message) {
  errorDiv.textContent = message;
  errorDiv.classList.remove('hidden');
  hideLoading();
}

// Fetch movies
async function fetchMovies(endpoint) {
  showLoading();
  try {
    const response = await fetch(`${BASE_URL}${endpoint}?api_key=${API_KEY}&language=en-US`);
    if (!response.ok) throw new Error('Failed to fetch data');
    
    const data = await response.json();
    displayMovies(data.results);
  } catch (err) {
    showError('Failed to load movies. Please check your API key and internet connection.');
    console.error(err);
  }
}

// Display movies in grid
function displayMovies(movies) {
  hideLoading();
  moviesGrid.innerHTML = '';

  if (movies.length === 0) {
    moviesGrid.innerHTML = '<p style="grid-column: 1/-1; text-align:center; color:#aaa;">No movies found.</p>';
    return;
  }

  movies.forEach(movie => {
    const isInWatchlist = watchlist.some(m => m.id === movie.id);
    
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.innerHTML = `
      <img src="${movie.poster_path ? IMAGE_BASE_URL + movie.poster_path : 'https://via.placeholder.com/500x750?text=No+Image'}" 
           alt="${movie.title}">
      <div class="movie-info">
        <h3>${movie.title}</h3>
        <p>${movie.release_date ? movie.release_date.split('-')[0] : 'N/A'}</p>
        <p class="rating">★ ${movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}</p>
        <button class="watchlist-btn" onclick="toggleWatchlist(event, ${movie.id}, '${movie.title}', '${movie.poster_path || ''}', '${movie.release_date || ''}')">
          ${isInWatchlist ? '❤️ In Watchlist' : 'Add to Watchlist'}
        </button>
      </div>
    `;
    card.onclick = (e) => {
      if (!e.target.classList.contains('watchlist-btn')) {
        showMovieDetails(movie.id);
      }
    };
    moviesGrid.appendChild(card);
  });
}

// Search movies
async function searchMovies() {
  const query = document.getElementById('searchInput').value.trim();
  if (!query) {
    showError('Please enter a movie title');
    return;
  }
  
  pageTitle.textContent = `Search Results for "${query}"`;
  
  showLoading();
  try {
    const response = await fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}&language=en-US`);
    const data = await response.json();
    displayMovies(data.results);
  } catch (err) {
    showError('Search failed. Please try again.');
  }
}

// Load categories
function loadCategory(category) {
  let endpoint = '';
  let title = '';
  
  switch(category) {
    case 'popular':
      endpoint = '/movie/popular';
      title = 'Popular Movies';
      break;
    case 'top_rated':
      endpoint = '/movie/top_rated';
      title = 'Top Rated Movies';
      break;
    case 'now_playing':
      endpoint = '/movie/now_playing';
      title = 'Now Playing';
      break;
    default:
      endpoint = '/movie/popular';
      title = 'Popular Movies';
  }
  
  pageTitle.textContent = title;
  fetchMovies(endpoint);
}

// Show home (default popular)
function showHome() {
  document.getElementById('searchInput').value = '';
  pageTitle.textContent = 'Popular Movies';
  fetchMovies('/movie/popular');
}

// Show movie details in modal
async function showMovieDetails(movieId) {
  try {
    const response = await fetch(`${BASE_URL}/movie/${movieId}?api_key=${API_KEY}&language=en-US`);
    const movie = await response.json();
    
    const genres = movie.genres ? movie.genres.map(g => g.name).join(', ') : 'N/A';
    
    modalBody.innerHTML = `
      <img src="${movie.poster_path ? IMAGE_BASE_URL + movie.poster_path : 'https://via.placeholder.com/500x750'}" 
           class="modal-poster" alt="${movie.title}">
      <div class="modal-info">
        <h2>${movie.title}</h2>
        <div class="meta">
          <p><strong>Release Date:</strong> ${movie.release_date || 'N/A'}</p>
          <p><strong>Rating:</strong> ★ ${movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'} (${movie.vote_count} votes)</p>
          <p><strong>Runtime:</strong> ${movie.runtime ? movie.runtime + ' minutes' : 'N/A'}</p>
          <p><strong>Genres:</strong> ${genres}</p>
        </div>
        <p><strong>Overview:</strong><br>${movie.overview || 'No overview available.'}</p>
        
        <button class="watchlist-btn" onclick="toggleWatchlistFromModal(${movie.id}, '${movie.title}', '${movie.poster_path || ''}', '${movie.release_date || ''}')">
          ${watchlist.some(m => m.id === movie.id) ? '❤️ Remove from Watchlist' : 'Add to Watchlist'}
        </button>
      </div>
    `;
    
    modal.classList.remove('hidden');
  } catch (err) {
    alert('Failed to load movie details');
  }
}

function closeModal() {
  modal.classList.add('hidden');
}

// Toggle watchlist
function toggleWatchlist(e, id, title, posterPath, releaseDate) {
  e.stopPropagation(); // Prevent opening modal
  
  const movie = { id, title, poster_path: posterPath, release_date: releaseDate };
  
  const index = watchlist.findIndex(m => m.id === id);
  
  if (index > -1) {
    watchlist.splice(index, 1);
  } else {
    watchlist.push(movie);
  }
  
  localStorage.setItem('watchlist', JSON.stringify(watchlist));
  
  // Refresh current view
  const currentTitle = pageTitle.textContent;
  if (currentTitle === 'Watchlist') {
    showWatchlist();
  } else {
    // Re-render current movies to update button text
    loadCategory('popular'); // Simple way — you can improve this
  }
}

function toggleWatchlistFromModal(id, title, posterPath, releaseDate) {
  toggleWatchlist({stopPropagation: () => {}}, id, title, posterPath, releaseDate);
  closeModal();
}

// Show Watchlist page
function showWatchlist() {
  pageTitle.textContent = 'My Watchlist';
  
  if (watchlist.length === 0) {
    moviesGrid.innerHTML = '<p style="grid-column: 1/-1; text-align:center; color:#aaa; padding: 3rem;">Your watchlist is empty. Add some movies!</p>';
    hideLoading();
    return;
  }
  
  displayMovies(watchlist);
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  showHome();
  
  // Close modal when clicking outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
});