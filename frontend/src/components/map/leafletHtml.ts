import type { MapPoint, UserCoordinates } from './types';

function safeJsonEmbed(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export function buildLeafletHtml(
  points: MapPoint[],
  userLocation: UserCoordinates | null | undefined,
  enablePointSelection: boolean,
  pickerCoordinate?: UserCoordinates | null,
  enableCoordinatePicker?: boolean
): string {
  const payload = safeJsonEmbed({
    points,
    userLocation: userLocation ?? null,
    enablePointSelection,
    pickerCoordinate: pickerCoordinate ?? null,
    enableCoordinatePicker: Boolean(enableCoordinatePicker),
  });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #EDF2EE;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      touch-action: none;
      overscroll-behavior: none;
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
    }
    .leaflet-container {
      touch-action: none;
      overscroll-behavior: none;
    }
    .leaflet-control-container,
    .leaflet-popup,
    .eco-popup-btn {
      touch-action: manipulation;
    }
    .eco-popup { min-width: 190px; max-width: 250px; }
    .eco-popup-title { font-size: 14px; font-weight: 700; color: #112218; margin-bottom: 4px; }
    .eco-popup-address { font-size: 12px; line-height: 1.4; color: #445C4E; margin-bottom: 8px; }
    .eco-popup-materials {
      font-size: 12px;
      line-height: 1.4;
      color: #1F3A2B;
      background: #EFF6F2;
      border-radius: 6px;
      padding: 6px 8px;
      margin-bottom: 8px;
    }
    .eco-popup-materials-label {
      font-weight: 600;
      color: #157A4C;
    }
    .eco-popup-btn {
      display: inline-block;
      width: 100%;
      padding: 8px 12px;
      border: 0;
      border-radius: 8px;
      background: #157A4C;
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
    }
    .eco-popup-btn:hover { background: #0F603B; }
    .map-fallback {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      padding: 24px;
      text-align: center;
      color: #445C4E;
      font-size: 14px;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function () {
      var data = ${payload};
      var mapEl = document.getElementById('map');

      if (typeof L === 'undefined') {
        mapEl.innerHTML = '<div class="map-fallback">Não foi possível carregar o mapa no momento. Verifique sua conexão e tente atualizar.</div>';
        return;
      }

      var map = L.map('map', {
        zoomControl: true,
        attributionControl: true,
        dragging: true,
        touchZoom: true,
        bounceAtZoomLimits: false,
        tapTolerance: 15,
        zoomSnap: 0.5
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      var bounds = [];

      var pointIcon = L.divIcon({
        className: 'eco-pin-wrapper',
        html: '<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0z" fill="#157A4C"/><circle cx="14" cy="14" r="5.5" fill="#FFFFFF"/></svg>',
        iconSize: [28, 36],
        iconAnchor: [14, 36],
        popupAnchor: [0, -34]
      });

      var userIcon = L.divIcon({
        className: 'eco-user-wrapper',
        html: '<svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="11" cy="11" r="10" fill="#1D5B79" fill-opacity="0.2"/><circle cx="11" cy="11" r="6" fill="#1D5B79" stroke="#FFFFFF" stroke-width="2.5"/></svg>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        popupAnchor: [0, -12]
      });

      function escapeHtml(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function emitMessage(payloadObj) {
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(JSON.stringify(payloadObj));
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(payloadObj, '*');
        }
      }

      var interactionActive = false;

      function setInteractionActive(active) {
        var next = Boolean(active);
        if (interactionActive === next) {
          return;
        }
        interactionActive = next;
        emitMessage({
          source: 'ecocoleta-map',
          type: 'interaction',
          active: next
        });
      }

      mapEl.addEventListener('touchstart', function () {
        setInteractionActive(true);
      }, { passive: true, capture: true });

      function handleTouchRelease(ev) {
        if (!ev.touches || ev.touches.length === 0) {
          setInteractionActive(false);
        }
      }

      window.addEventListener('touchend', handleTouchRelease, { passive: true, capture: true });
      window.addEventListener('touchcancel', handleTouchRelease, { passive: true, capture: true });
      window.addEventListener('blur', function () {
        setInteractionActive(false);
      });

      window.__selectEcoPoint = function (id) {
        emitMessage({
          source: 'ecocoleta-map',
          type: 'selectPoint',
          id: id
        });
      };

      data.points.forEach(function (pt) {
        var latLng = [pt.latitude, pt.longitude];
        bounds.push(latLng);

        var marker = L.marker(latLng, { icon: pointIcon }).addTo(map);
        var materialsList = Array.isArray(pt.materiais)
          ? pt.materiais.filter(function (item) { return typeof item === 'string' && item.trim().length > 0; })
          : [];
        var materialsHtml = '';
        if (materialsList.length > 0) {
          var previewLimit = 4;
          var previewText = materialsList.slice(0, previewLimit).map(escapeHtml).join(', ');
          var extraCount = materialsList.length - previewLimit;
          var extraText = extraCount > 0 ? ' (+' + extraCount + ')' : '';
          materialsHtml =
            '<div class="eco-popup-materials">' +
            '<span class="eco-popup-materials-label">Aceita:</span> ' +
            previewText +
            extraText +
            '</div>';
        }

        var btnHtml = data.enablePointSelection
          ? '<button type="button" class="eco-popup-btn" onclick="window.__selectEcoPoint(' + Number(pt.id) + ')">Ver detalhes</button>'
          : '';

        var popupHtml =
          '<div class="eco-popup">' +
          '<div class="eco-popup-title">' + escapeHtml(pt.nome) + '</div>' +
          '<div class="eco-popup-address">' + escapeHtml(pt.endereco) + '</div>' +
          materialsHtml +
          btnHtml +
          '</div>';

        marker.bindPopup(popupHtml);
      });

      if (data.userLocation) {
        var userLatLng = [data.userLocation.latitude, data.userLocation.longitude];
        bounds.push(userLatLng);
        L.marker(userLatLng, { icon: userIcon })
          .addTo(map)
          .bindPopup('<div class="eco-popup"><div class="eco-popup-title">Sua localização</div></div>');
      }

      var pickerMarker = null;

      function emitPicked(lat, lng) {
        emitMessage({
          source: 'ecocoleta-map',
          type: 'pickCoordinate',
          latitude: Number(lat.toFixed(7)),
          longitude: Number(lng.toFixed(7))
        });
      }

      function setPickerMarker(lat, lng) {
        if (pickerMarker) {
          pickerMarker.setLatLng([lat, lng]);
        } else {
          pickerMarker = L.marker([lat, lng], {
            icon: pointIcon,
            draggable: true
          }).addTo(map);

          pickerMarker.on('dragend', function (ev) {
            var pos = ev.target.getLatLng();
            emitPicked(pos.lat, pos.lng);
          });
        }
      }

      if (data.enableCoordinatePicker) {
        if (data.pickerCoordinate) {
          var pickLatLng = [data.pickerCoordinate.latitude, data.pickerCoordinate.longitude];
          bounds.push(pickLatLng);
          setPickerMarker(data.pickerCoordinate.latitude, data.pickerCoordinate.longitude);
        }

        map.on('click', function (ev) {
          setPickerMarker(ev.latlng.lat, ev.latlng.lng);
          emitPicked(ev.latlng.lat, ev.latlng.lng);
        });
      }

      if (bounds.length === 1) {
        map.setView(bounds[0], 16);
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
      } else {
        map.setView([-14.235, -51.925], 4);
      }
    })();
  </script>
</body>
</html>`;
}
