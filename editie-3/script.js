/* ==========================================================================
   EDITIE-3/SCRIPT.JS — 6 nummers, audio-engine & Stand 1 / 2 / 3 Phone View
   ========================================================================== */
const ED3_TRACKS = [
  { id: 1, title: 'Drive Slow', artist: 'Kanye West', src: '../audio/01.mp3', cover: '../covers/01.jpg' },
  { id: 2, title: '20201203', artist: 'Mac DeMarco', src: '../audio/02.mp3', cover: '../covers/02.jpg' },
  { id: 3, title: "Everybody's Got to Learn Sometime", artist: 'The Korgis', src: '../audio/03.mp3', cover: '../covers/03.jpg' },
  { id: 4, title: 'Outside', artist: 'Freddie Gibbs', src: '../audio/04.mp3', cover: '../covers/04.jpg' },
  { id: 5, title: "It Ain't No Use", artist: 'Thundercat', src: '../audio/05.mp3', cover: '../covers/05.jpg' },
  { id: 6, title: 'All Falls Down', artist: 'Kanye West', src: '../audio/06.mp3', cover: '../covers/06.jpg' }
];

class EditionThreePlayer {
  constructor(tracks) {
    this.tracks = tracks;
    this.audio = new Audio();
    this.audio.preload = 'metadata';

    this.currentIndex = 0;
    this.hasSelectedSong = false;
    this.isExpanded = false;
    this.isShuffle = false;
    this.audioTarget = 'phone';
    this.sortMode = 0;
    this.searchQuery = '';
    this.isScrubbing = false;

    this.shell = document.getElementById('ed3Shell');
    this.phoneListEl = document.getElementById('phoneTracklist');
    this.desktopListEl = document.getElementById('desktopTracklist');
    this.miniBar = document.getElementById('phoneMiniBar');
    this.expandedSheet = document.getElementById('phoneExpandedSheet');

    this.bindEvents();
    this.renderLists();
    this.syncUI();
  }

  bindEvents() {
    this.audio.addEventListener('timeupdate', () => {
      if (!this.isScrubbing) this.updateScrubber();
    });
    this.audio.addEventListener('loadedmetadata', () => this.updateScrubber());
    this.audio.addEventListener('play', () => this.syncUI());
    this.audio.addEventListener('pause', () => this.syncUI());
    this.audio.addEventListener('ended', () => this.nextTrack());

    const togglePlay = () => {
      if (typeof soundEngine !== 'undefined') soundEngine.unlock();
      if (!this.hasSelectedSong) {
        this.selectTrack(this.currentIndex, true);
        return;
      }
      if (this.audio.paused) {
        this.audio.play().catch(() => {});
      } else {
        this.audio.pause();
      }
    };

    document.getElementById('phoneBigPlayBtn').addEventListener('click', togglePlay);
    document.getElementById('phoneMiniPlayBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      togglePlay();
    });
    document.getElementById('phoneSheetPlayBtn').addEventListener('click', togglePlay);
    document.getElementById('desktopPlayBtn').addEventListener('click', togglePlay);

    document.getElementById('phoneMiniOpenArea').addEventListener('click', () => {
      this.setExpanded(true);
    });
    document.getElementById('phoneCollapseBtn').addEventListener('click', () => {
      this.setExpanded(false);
    });
    document.getElementById('phoneSheetCover').addEventListener('click', () => {
      this.setExpanded(false);
    });

    document.getElementById('phonePrevBtn').addEventListener('click', () => this.prevTrack());
    document.getElementById('phoneNextBtn').addEventListener('click', () => this.nextTrack());

    document.querySelectorAll('[data-device-slider]').forEach((sliderEl) => {
      sliderEl.addEventListener('click', (e) => {
        e.stopPropagation();
        const slotBtn = e.target.closest('.device-slot-btn');
        if (slotBtn) {
          this.setAudioTarget(slotBtn.dataset.device);
          return;
        }
        const rect = sliderEl.getBoundingClientRect();
        this.setAudioTarget((e.clientX - rect.left) > rect.width * 0.5 ? 'laptop' : 'phone');
      });
    });

    const toggleShuffle = (btn) => {
      this.isShuffle = !this.isShuffle;
      btn.classList.toggle('active', this.isShuffle);
    };
    document.getElementById('phoneShuffleBtn').addEventListener('click', (e) => toggleShuffle(e.currentTarget));
    document.getElementById('desktopShuffleBtn').addEventListener('click', (e) => toggleShuffle(e.currentTarget));

    document.getElementById('phoneSearchInput').addEventListener('input', (e) => {
      this.searchQuery = e.target.value.trim().toLowerCase();
      this.renderLists();
    });

    document.getElementById('phoneSortBtn').addEventListener('click', (e) => {
      this.sortMode = (this.sortMode + 1) % 2;
      e.currentTarget.textContent = this.sortMode === 1 ? 'A–Z' : 'SORT';
      this.renderLists();
    });

    this.attachScrubber(document.getElementById('phoneMiniScrubber'));
    this.attachScrubber(document.getElementById('phoneSheetScrubber'));
  }

  attachScrubber(el) {
    const seekTo = (clientX) => {
      if (!this.audio.duration || Number.isNaN(this.audio.duration)) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      this.audio.currentTime = ratio * this.audio.duration;
      this.updateScrubber();
    };

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.isScrubbing = true;
      el.setPointerCapture(e.pointerId);
      seekTo(e.clientX);
    });
    el.addEventListener('pointermove', (e) => {
      if (this.isScrubbing) seekTo(e.clientX);
    });
    const release = (e) => {
      if (!this.isScrubbing) return;
      this.isScrubbing = false;
      if (e && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  setAudioTarget(target) {
    this.audioTarget = target === 'laptop' ? 'laptop' : 'phone';
    this.syncUI();
  }

  selectTrack(index, autoplay = true) {
    if (typeof soundEngine !== 'undefined') soundEngine.unlock();
    this.currentIndex = (index + this.tracks.length) % this.tracks.length;
    this.hasSelectedSong = true;
    const track = this.tracks[this.currentIndex];
    this.audio.src = track.src;
    this.audio.currentTime = 0;
    if (autoplay) {
      this.audio.play().catch(() => {});
    }
    this.syncUI();
    this.renderLists();
  }

  prevTrack() {
    this.selectTrack(this.currentIndex - 1, true);
  }

  nextTrack() {
    if (this.isShuffle && this.tracks.length > 1) {
      let next = Math.floor(Math.random() * this.tracks.length);
      if (next === this.currentIndex) next = (next + 1) % this.tracks.length;
      this.selectTrack(next, true);
    } else {
      this.selectTrack(this.currentIndex + 1, true);
    }
  }

  setExpanded(expanded) {
    this.isExpanded = expanded;
    this.syncUI();
  }

  formatTime(sec) {
    if (!sec || Number.isNaN(sec) || !Number.isFinite(sec)) return '0:00';
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
  }

  updateScrubber() {
    const cur = this.audio.currentTime || 0;
    const dur = this.audio.duration || 0;
    const pct = dur > 0 ? `${Math.min(100, (cur / dur) * 100).toFixed(2)}%` : '0%';
    const curStr = this.formatTime(cur);
    const durStr = this.formatTime(dur);

    document.getElementById('phoneMiniFill').style.width = pct;
    document.getElementById('phoneMiniThumb').style.left = pct;
    document.getElementById('phoneMiniElapsed').textContent = curStr;
    document.getElementById('phoneMiniDuration').textContent = durStr;

    document.getElementById('phoneSheetFill').style.width = pct;
    document.getElementById('phoneSheetThumb').style.left = pct;
    document.getElementById('phoneSheetElapsed').textContent = curStr;
    document.getElementById('phoneSheetDuration').textContent = durStr;
  }

  syncUI() {
    const track = this.tracks[this.currentIndex];
    const isPlaying = !this.audio.paused;
    const isLaptop = this.audioTarget === 'laptop';

    this.shell.classList.toggle('has-mini', this.hasSelectedSong && !this.isExpanded);
    this.shell.classList.toggle('has-expanded', this.hasSelectedSong && this.isExpanded);
    this.miniBar.classList.toggle('visible', this.hasSelectedSong && !this.isExpanded);
    this.expandedSheet.classList.toggle('open', this.hasSelectedSong && this.isExpanded);

    document.querySelectorAll('[data-device-slider]').forEach((sliderEl) => {
      sliderEl.classList.toggle('is-laptop', isLaptop);
      sliderEl.querySelectorAll('.device-slot-btn').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.device === this.audioTarget);
      });
    });

    document.getElementById('phoneMiniCover').innerHTML = `<img src="${track.cover}" alt="${track.title}">`;
    document.getElementById('phoneMiniTitle').textContent = track.title.toUpperCase();
    document.getElementById('phoneMiniArtist').textContent = track.artist.toUpperCase();

    document.getElementById('phoneSheetCoverImg').src = track.cover;
    document.getElementById('phoneSheetCoverImg').alt = track.title;
    document.getElementById('phoneSheetTitle').textContent = track.title.toUpperCase();
    document.getElementById('phoneSheetArtist').textContent = track.artist.toUpperCase();

    const playSvg = '<polygon points="6,4 20,12 6,20"></polygon>';
    const pauseSvg = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
    const icon = isPlaying ? pauseSvg : playSvg;

    document.getElementById('phoneBigPlayIcon').innerHTML = icon;
    document.getElementById('phoneMiniPlayIcon').innerHTML = icon;
    document.getElementById('phoneSheetPlayIcon').innerHTML = icon;
    document.getElementById('desktopPlayIcon')?.setAttribute('data-state', isPlaying ? 'pause' : 'play');
    document.getElementById('desktopPlayBtn').textContent = isPlaying ? 'PAUSE' : 'PLAY';

    this.updateScrubber();
  }

  renderLists() {
    let items = this.tracks.map((track, idx) => ({ track, idx }));
    if (this.searchQuery) {
      items = items.filter(({ track }) =>
        track.title.toLowerCase().includes(this.searchQuery) ||
        track.artist.toLowerCase().includes(this.searchQuery)
      );
    }
    if (this.sortMode === 1) {
      items.sort((a, b) => a.track.title.localeCompare(b.track.title));
    }

    this.phoneListEl.innerHTML = '';
    this.desktopListEl.innerHTML = '';

    items.forEach(({ track, idx }) => {
      const isCurrent = this.hasSelectedSong && idx === this.currentIndex;

      const row = document.createElement('div');
      row.className = `ed3-track-row${isCurrent ? ' is-current' : ''}`;
      row.innerHTML = `
        <div class="ed3-track-thumb"><img src="${track.cover}" alt="${track.title}"></div>
        <div class="ed3-track-pill">
          <span class="ed3-track-title">${track.title}</span>
          <span class="ed3-track-artist">${track.artist}</span>
        </div>
      `;
      row.addEventListener('click', () => this.selectTrack(idx, true));
      this.phoneListEl.appendChild(row);

      const dRow = document.createElement('div');
      dRow.className = `ed3-desktop-row${isCurrent ? ' is-current' : ''}`;
      dRow.innerHTML = `<span>${String(track.id).padStart(2, '0')} · ${track.title}</span><span>${track.artist}</span>`;
      dRow.addEventListener('click', () => this.selectTrack(idx, true));
      this.desktopListEl.appendChild(dRow);
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new EditionThreePlayer(ED3_TRACKS);
});
