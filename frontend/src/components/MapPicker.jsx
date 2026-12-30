import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const GIU = [30.004, 31.7004];

function Click({ onPick, position }) {
  const map = useMap();
  useMapEvents({ click: (e) => onPick(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6)) });
  useEffect(() => {
    if (position) map.panTo(position);
  }, [position?.[0], position?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// click the map to set a station's location
export default function MapPicker({ latitude, longitude, onPick }) {
  const position = latitude !== "" && longitude !== "" ? [Number(latitude), Number(longitude)] : null;
  return (
    <div className="map picker">
      <MapContainer center={position ?? GIU} zoom={16} style={{ height: "100%" }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {position && <CircleMarker center={position} radius={10} pathOptions={{ color: "#fff", weight: 3, fillColor: "#C8282B", fillOpacity: 1 }} />}
        <Click onPick={onPick} position={position} />
      </MapContainer>
    </div>
  );
}
