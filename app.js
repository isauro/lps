/* ----------------------------------------------------
   PÍCÁRÁ PLAY - MOTOR LÓGICO DE LA APLICACIÓN (app.js)
   ---------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  // --- ELEMENTOS DEL DOM ---
  const chaptersGrid = document.getElementById('chaptersGrid');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const btnBingeWatch = document.getElementById('btnBingeWatch');
  const btnLoadDemos = document.getElementById('btnLoadDemos');
  const chapterCountText = document.getElementById('chapterCountText');
  const sectionHeader = document.getElementById('sectionHeader');
  
  // Elementos del Modal
  const cinemaModal = document.getElementById('cinemaModal');
  const modalChapterLabel = document.getElementById('modalChapterLabel');
  const modalChapterTitle = document.getElementById('modalChapterTitle');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const modalVideoViewport = document.getElementById('modalVideoViewport');
  const modalDescContent = document.getElementById('modalDescContent');
  const btnNavPrev = document.getElementById('btnNavPrev');
  const btnNavNext = document.getElementById('btnNavNext');
  const btnExternalLink = document.getElementById('btnExternalLink');
  const btnMaximizeModal = document.getElementById('btnMaximizeModal');

  // --- VARIABLES DE ESTADO ---
  let chapters = [];
  let activeChapterIndex = -1; // Índice (0-based) del capítulo reproduciéndose actualmente
  let globalSeriesTitle = "La Pícara Soñadora"; // Título por defecto

  // --- CONFIGURACIÓN DE GRADIENTES PARA ENRIQUECER LAS TARJETAS ---
  const gradientPresets = [
    { start: '#ff2d78', end: '#8b2eff' }, // Pink to Purple (Cyberpunk)
    { start: '#00f2fe', end: '#4facfe' }, // Cyan to Blue (Deep Water)
    { start: '#f5c518', end: '#ff7b00' }, // Gold to Orange (Fire)
    { start: '#42e695', end: '#3bb2b8' }, // Green to Teal (Aura)
    { start: '#f12711', end: '#f5af19' }, // Sunset Orange to Gold
    { start: '#b92b27', end: '#1565c0' }  // Deep Red to Deep Blue
  ];

  // --- LÓGICA DE GENERACIÓN DE SINOPSIS TELENOVELESCAS ---
  function getTelenovelaSynopsis(num, seriesTitle) {
    const templates = [
      "Lupita vive en secreto dentro del gran almacén Snyders, cuidando de no ser descubierta por los guardias mientras sueña con terminar sus estudios.",
      "Alfredo, el joven heredero del almacén, comienza a trabajar incógnito como un empleado de piso más, cruzándose en el camino de la encantadora Lupita.",
      "Un divertido enredo amoroso comienza a tejerse cuando Alfredo intenta ganarse la confianza de Lupita sin revelar su verdadera fortuna de millonario.",
      "La complicidad entre Lupita y Alfredo crece de noche, compartiendo momentos mágicos en el almacén una vez que cierran las puertas al público.",
      "Los malentendidos abundan cuando los amigos del almacén intentan ayudar a Lupita en sus apuros económicos, creando graciosas confusiones.",
      "La misteriosa doble vida de Lupita está en constante peligro de ser expuesta mientras ella lucha por mantener sus ilusiones y su gran secreto.",
      "Alfredo planea una hermosa sorpresa para Lupita dentro de la tienda, desafiando las estrictas reglas de su adinerada familia.",
      "Las sospechas aumentan en la administración del almacén y Lupita debe desplegar todo su ingenio para esquivar a los investigadores."
    ];
    const template = templates[(num - 1) % templates.length];
    return `Capítulo ${num}. ${template}`;
  }

  // --- 1. CARGA Y PARSEO DE ENLACES ---
  async function loadChapters() {
    // 1. Intentar usar los datos pre-compilados en data.js para evitar problemas de CORS o fetch
    if (window.seriesData && window.seriesData.chapters && window.seriesData.chapters.length > 0) {
      console.log('Cargando capítulos desde window.seriesData (data.js)');
      globalSeriesTitle = window.seriesData.title || "La Pícara Soñadora";
      chapters = window.seriesData.chapters;

      // Actualizar título e interfaz
      document.title = `${globalSeriesTitle} | Serie Completa y Reproductor`;
      const logoTextContainer = document.querySelector('.logo-text');
      if (logoTextContainer) {
        logoTextContainer.innerHTML = globalSeriesTitle.toUpperCase().replace('SOÑADORA', '<span>SOÑADORA</span>');
      }
      const heroTitle = document.getElementById('heroTitle');
      if (heroTitle) {
        heroTitle.textContent = globalSeriesTitle;
      }
      
      renderChaptersGrid(chapters);
      return;
    }

    // 2. Fallback: Carga dinámica por fetch si no están cargados en window.seriesData
    try {
      const response = await fetch('links.txt');
      if (!response.ok) {
        throw new Error('No se pudo encontrar o leer el archivo links.txt');
      }
      
      const text = await response.text();
      parseLinksFile(text);
    } catch (error) {
      console.warn('Advertencia al cargar links.txt:', error.message);
      showEmptyState();
    }
  }

  function parseLinksFile(content) {
    chapters = [];
    const lines = content.split(/\r?\n/);
    let parsedCount = 0;
    let firstLineProcessed = false;

    lines.forEach((line) => {
      const trimmedLine = line.trim();
      
      // Ignorar líneas vacías y comentarios que comienzan con '#'
      if (!trimmedLine || trimmedLine.startsWith('#')) {
        return;
      }

      // Detectar la primera línea que contenga el título de la telenovela
      if (!firstLineProcessed && !trimmedLine.includes('http') && !trimmedLine.includes('www.')) {
        globalSeriesTitle = trimmedLine;
        firstLineProcessed = true;
        
        // Actualizar la interfaz con el nombre real de la serie
        document.title = `${globalSeriesTitle} | Serie Completa y Reproductor`;
        
        // Actualizar el header dinámicamente con estilo
        const logoTextContainer = document.querySelector('.logo-text');
        if (logoTextContainer) {
          // Reemplaza los espacios por estilos o añade spans
          logoTextContainer.innerHTML = globalSeriesTitle.toUpperCase().replace('SOÑADORA', '<span>SOÑADORA</span>');
        }
        
        const heroTitle = document.getElementById('heroTitle');
        if (heroTitle) {
          heroTitle.textContent = globalSeriesTitle;
        }
        return;
      }

      if (!firstLineProcessed) {
        firstLineProcessed = true; // Si la primera línea ya era un enlace
      }

      let videoUrl = "";
      let title = "";
      let description = "";
      let thumbnail = "portada.jpg"; // Imagen por defecto

      // Soporte para dos formatos:
      // Formato A: URL | Título | Descripción | Miniatura
      // Formato B: "Capitulo N URL"
      if (trimmedLine.includes('|')) {
        const parts = trimmedLine.split('|').map(p => p.trim());
        videoUrl = parts[0];
        parsedCount++;
        title = parts[1] || `Capítulo ${parsedCount}`;
        description = parts[2] || getTelenovelaSynopsis(parsedCount, globalSeriesTitle);
        thumbnail = parts[3] || "portada.jpg";
      } else {
        const httpIndex = trimmedLine.indexOf('http');
        if (httpIndex !== -1) {
          videoUrl = trimmedLine.substring(httpIndex).trim();
          const prefix = trimmedLine.substring(0, httpIndex).trim();
          
          parsedCount++;
          title = prefix || `Capítulo ${parsedCount}`;
          description = getTelenovelaSynopsis(parsedCount, globalSeriesTitle);
        }
      }

      if (!videoUrl) return;

      const gradIndex = (parsedCount - 1) % gradientPresets.length;
      const gradient = gradientPresets[gradIndex];

      chapters.push({
        id: parsedCount,
        url: videoUrl,
        title: title,
        description: description,
        thumbnail: thumbnail,
        gradient: gradient
      });
    });

    if (chapters.length === 0) {
      showEmptyState();
    } else {
      renderChaptersGrid(chapters);
    }
  }

  // --- 2. RENDERIZACIÓN DE TARJETAS ---
  function renderChaptersGrid(items) {
    chaptersGrid.innerHTML = '';
    emptyState.style.display = 'none';
    sectionHeader.style.display = 'flex';
    chaptersGrid.style.display = 'grid';

    // Actualizar contador
    chapterCountText.textContent = chapters.length;

    if (items.length === 0) {
      chaptersGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 2rem; color: var(--text-secondary);">
          <i data-lucide="search-code" style="width: 48px; height: 48px; color: var(--text-muted); margin-bottom: 1rem;"></i>
          <p style="font-size: 1.1rem;">No se encontraron episodios que coincidan con la búsqueda.</p>
        </div>
      `;
      lucide.createIcons();
      return;
    }

    items.forEach((chapter) => {
      const absoluteIndex = chapters.findIndex(c => c.id === chapter.id);

      const card = document.createElement('article');
      card.className = 'chapter-card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', `Reproducir ${chapter.title}`);

      // Generar miniatura estilizada con superposición de gradiente único y la portada de fondo
      const thumbnailHTML = `
        <div class="card-thumbnail-placeholder" style="--gradient-start: ${chapter.gradient.start}; --gradient-end: ${chapter.gradient.end};">
          <img src="${chapter.thumbnail}" class="card-thumbnail" alt="${chapter.title}" loading="lazy">
          <div class="card-thumbnail-tint" style="background: linear-gradient(to top, rgba(7, 7, 10, 0.95) 5%, rgba(${hexToRgb(chapter.gradient.start)}, 0.45) 50%, rgba(0,0,0,0.2) 100%);"></div>
          <div class="placeholder-pattern"></div>
          <div class="placeholder-num-glow" style="text-shadow: 0 0 15px ${chapter.gradient.start}">${chapter.id}</div>
        </div>
      `;

      card.innerHTML = `
        <div class="card-thumbnail-container">
          <span class="card-badge">CAPÍTULO ${chapter.id}</span>
          ${thumbnailHTML}
          <div class="play-overlay">
            <div class="play-icon-glow"></div>
          </div>
        </div>
        <div class="card-info">
          <h3 class="card-title">${chapter.title}</h3>
          <p class="card-desc">${chapter.description}</p>
        </div>
      `;

      // Eventos
      card.addEventListener('click', () => {
        openPlayer(absoluteIndex);
      });

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPlayer(absoluteIndex);
        }
      });

      chaptersGrid.appendChild(card);
    });

    lucide.createIcons();
  }

  // Helper para convertir HEX a RGB
  function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? 
      `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` 
      : '255, 45, 120';
  }

  function showEmptyState() {
    chaptersGrid.style.display = 'none';
    sectionHeader.style.display = 'none';
    emptyState.style.display = 'flex';
    chapterCountText.textContent = '0';
    lucide.createIcons();
  }

  // --- 3. REPRODUCTOR MULTIMEDIA CINEMÁTICO ---
  function openPlayer(index) {
    if (index < 0 || index >= chapters.length) return;
    
    activeChapterIndex = index;
    const chapter = chapters[activeChapterIndex];

    // 1. Configurar metadatos del modal
    modalChapterLabel.textContent = `CAPÍTULO ${chapter.id}`;
    modalChapterTitle.textContent = chapter.title;
    modalDescContent.textContent = chapter.description;
    
    if (btnExternalLink) {
      btnExternalLink.href = chapter.url;
      const btnText = btnExternalLink.querySelector('span');
      if (btnText) {
        if (isGoogleDriveUrl(chapter.url)) {
          btnText.textContent = 'Abrir en Google Drive';
          btnExternalLink.title = 'Ver directamente en Google Drive';
        } else if (isFacebookUrl(chapter.url)) {
          btnText.textContent = 'Abrir en Facebook';
          btnExternalLink.title = 'Ver directamente en Facebook';
        } else if (isYouTubeUrl(chapter.url)) {
          btnText.textContent = 'Abrir en YouTube';
          btnExternalLink.title = 'Ver directamente en YouTube';
        } else {
          btnText.textContent = 'Abrir Enlace';
          btnExternalLink.title = 'Ver enlace del video';
        }
      }
    }

    // Actualizar dinámicamente la advertencia en el pie de página
    const playbackTipSpan = document.querySelector('.modal-playback-tip span');
    if (playbackTipSpan) {
      let platformName = 'Google Drive';
      if (isFacebookUrl(chapter.url)) platformName = 'Facebook';
      else if (isYouTubeUrl(chapter.url)) platformName = 'YouTube';
      else if (!isGoogleDriveUrl(chapter.url)) platformName = 'el origen';
      
      playbackTipSpan.innerHTML = `¿No se reproduce? Algunos navegadores bloquean el reproductor integrado por privacidad. Haz clic en <strong>"Abrir en ${platformName}"</strong> arriba para verlo directamente.`;
    }

    // 2. Limpiar el viewport de video
    modalVideoViewport.innerHTML = '';

    // 3. Procesar enlace y meter reproductor semántico o iframe de forma inteligente
    const url = chapter.url;
    let mediaElement = null;

    if (isFacebookUrl(url)) {
      // Caso Facebook: Utilizar Embedded Video Player Iframe codificado oficialmente
      const fbEmbedUrl = getFacebookEmbedUrl(url);
      mediaElement = document.createElement('iframe');
      mediaElement.className = 'cinema-media';
      mediaElement.src = fbEmbedUrl;
      mediaElement.title = chapter.title;
      mediaElement.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';
      mediaElement.allowFullscreen = true;
      mediaElement.style.border = 'none';
      mediaElement.style.overflow = 'hidden';
      mediaElement.scrolling = 'no';
    } else if (isYouTubeUrl(url)) {
      const youtubeId = getYouTubeId(url);
      mediaElement = document.createElement('iframe');
      mediaElement.className = 'cinema-media';
      mediaElement.src = `https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`;
      mediaElement.title = chapter.title;
      mediaElement.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      mediaElement.allowFullscreen = true;
    } else if (isGoogleDriveUrl(url)) {
      const driveEmbedUrl = convertGoogleDriveUrl(url);
      mediaElement = document.createElement('iframe');
      mediaElement.className = 'cinema-media';
      mediaElement.src = driveEmbedUrl;
      mediaElement.title = chapter.title;
      mediaElement.allow = 'autoplay';
      mediaElement.allowFullscreen = true;
    } else {
      mediaElement = document.createElement('video');
      mediaElement.className = 'cinema-media';
      mediaElement.controls = true;
      mediaElement.autoplay = true;
      mediaElement.preload = 'metadata';
      mediaElement.style.width = '100%';
      mediaElement.style.height = '100%';
      
      const source = document.createElement('source');
      source.src = url;
      if (url.endsWith('.webm')) source.type = 'video/webm';
      else if (url.endsWith('.ogg') || url.endsWith('.ogv')) source.type = 'video/ogg';
      else source.type = 'video/mp4';

      mediaElement.appendChild(source);
      mediaElement.innerHTML += 'Tu navegador no soporta reproducción de video nativa HTML5.';
    }

    modalVideoViewport.appendChild(mediaElement);

    // 4. Actualizar botones de navegación secuencial
    btnNavPrev.disabled = activeChapterIndex === 0;
    btnNavNext.disabled = activeChapterIndex === chapters.length - 1;

    // 5. Mostrar Modal con animación nativa
    cinemaModal.showModal();
    btnCloseModal.focus();
  }

  function closePlayer() {
    modalVideoViewport.innerHTML = '';
    cinemaModal.classList.remove('is-maximized');
    if (btnMaximizeModal) {
      btnMaximizeModal.innerHTML = '<i data-lucide="maximize" style="width: 18px; height: 18px;"></i>';
      btnMaximizeModal.title = "Maximizar en pantalla";
      btnMaximizeModal.setAttribute('aria-label', "Maximizar en pantalla");
      lucide.createIcons();
    }
    cinemaModal.close();
    activeChapterIndex = -1;
  }

  // --- 4. DETECTORES Y CONVERSORES DE URLS ---
  function isFacebookUrl(url) {
    return url.includes('facebook.com') || url.includes('fb.watch') || url.includes('fb.com');
  }

  function getFacebookEmbedUrl(url) {
    // Codificar URL de Facebook para inyección limpia
    const encodedUrl = encodeURIComponent(url.trim());
    return `https://www.facebook.com/plugins/video.php?href=${encodedUrl}&show_text=0&autoplay=true`;
  }

  function isYouTubeUrl(url) {
    return url.includes('youtube.com') || url.includes('youtu.be');
  }

  function getYouTubeId(url) {
    let videoId = '';
    try {
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
      const match = url.match(regExp);
      if (match && match[2].length === 11) {
        videoId = match[2];
      } else {
        const urlObj = new URL(url);
        if (urlObj.hostname === 'youtu.be') {
          videoId = urlObj.pathname.slice(1);
        } else {
          videoId = urlObj.searchParams.get('v');
        }
      }
    } catch (e) {
      console.error('Error al extraer ID de YouTube:', e);
    }
    return videoId || url;
  }

  function isGoogleDriveUrl(url) {
    return url.includes('drive.google.com');
  }

  function convertGoogleDriveUrl(url) {
    try {
      const driveMatch = url.match(/\/file\/d\/([^\/]+)/);
      if (driveMatch && driveMatch[1]) {
        return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
      }
    } catch (e) {
      console.error('Error al parsear enlace de Google Drive:', e);
    }
    return url;
  }

  btnCloseModal.addEventListener('click', closePlayer);

  if (btnMaximizeModal) {
    btnMaximizeModal.addEventListener('click', () => {
      cinemaModal.classList.toggle('is-maximized');
      const isMaximized = cinemaModal.classList.contains('is-maximized');
      
      if (isMaximized) {
        btnMaximizeModal.innerHTML = '<i data-lucide="minimize" style="width: 18px; height: 18px;"></i>';
        btnMaximizeModal.title = "Restaurar pantalla";
        btnMaximizeModal.setAttribute('aria-label', "Restaurar pantalla");
      } else {
        btnMaximizeModal.innerHTML = '<i data-lucide="maximize" style="width: 18px; height: 18px;"></i>';
        btnMaximizeModal.title = "Maximizar en pantalla";
        btnMaximizeModal.setAttribute('aria-label', "Maximizar en pantalla");
      }
      lucide.createIcons();
    });
  }

  btnNavPrev.addEventListener('click', () => {
    if (activeChapterIndex > 0) {
      openPlayer(activeChapterIndex - 1);
    }
  });

  btnNavNext.addEventListener('click', () => {
    if (activeChapterIndex < chapters.length - 1) {
      openPlayer(activeChapterIndex + 1);
    }
  });

  cinemaModal.addEventListener('click', (event) => {
    const rect = cinemaModal.getBoundingClientRect();
    const isInDialog = (
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom
    );
    if (!isInDialog) {
      closePlayer();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (!cinemaModal.open) return;

    if (e.key === 'ArrowRight') {
      if (activeChapterIndex < chapters.length - 1) {
        e.preventDefault();
        openPlayer(activeChapterIndex + 1);
      }
    } else if (e.key === 'ArrowLeft') {
      if (activeChapterIndex > 0) {
        e.preventDefault();
        openPlayer(activeChapterIndex - 1);
      }
    } else if (e.key === ' ') {
      const activeVideo = modalVideoViewport.querySelector('video');
      if (activeVideo) {
        e.preventDefault();
        if (activeVideo.paused) activeVideo.play();
        else activeVideo.pause();
      }
    }
  });

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    const filteredChapters = chapters.filter(chapter => {
      return (
        chapter.title.toLowerCase().includes(query) ||
        chapter.description.toLowerCase().includes(query)
      );
    });
    renderChaptersGrid(filteredChapters);
  });

  btnBingeWatch.addEventListener('click', () => {
    if (chapters.length > 0) {
      openPlayer(0);
    } else {
      alert('Aún no hay capítulos cargados.');
    }
  });

  // Carga de demostración si hiciera falta
  btnLoadDemos.style.display = 'none'; // Ya no se necesita el onboarding manual con demos locales

  // --- INICIO DE LA APLICACIÓN ---
  loadChapters();
});
