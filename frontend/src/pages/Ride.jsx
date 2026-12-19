import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import api from '../api/client'

// ADJUST THESE to match the real backend
const ACTIVE_RENTAL = '/rentals/active'
const bikeLocation = (bikeId) => `/bikes/${bikeId}/location`
const endRental = (rentalId) => `/rentals/${rentalId}/end`
const POLL_MS = 5000

export default function Ride() {
  const [rental, setRental] = useState(null)
  const [position, setPosition] = useState(null)
  const [stations, setStations] = useState([])
  const [stationId, setStationId] = useState('')
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [ending, setEnding] = useState(false)

  // 1. Load the active rental and the station list
  useEffect(() => {
    Promise.all([api.get(ACTIVE_RENTAL), api.get('/stations')])
      .then(([r, s]) => {
        setRental(r.data)
        setStations(s.data)
      })
      .catch((err) => {
        if (err.response?.status !== 404) {
          setError(err.response?.data?.error || 'Failed to load your ride')
        }
      })
      .finally(() => setLoading(false))
  }, [])

  // 2. Poll the bike location while a ride is active
  useEffect(() => {
    if (!rental || summary) return
    const load = () =>
      api.get(bikeLocation(rental.bike_id))
        .then((res) => setPosition([res.data.latitude, res.data.longitude]))
        .catch(() => {})
    load()
    const timer = setInterval(load, POLL_MS)
    return () => clearInterval(timer)
  }, [rental, summary])

  // 3. End the ride at the chosen station
  const handleEnd = async () => {
    if (!stationId) return setError('Please choose a station first')
    setEnding(true)
    setError('')
    try {
      const res = await api.post(endRental(rental.rental_id), { station_id: Number(stationId) })
      setSummary(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Could not end the ride')
    } finally {
      setEnding(false)
    }
  }

  if (loading) return <p>Loading your ride...</p>
  if (summary) {
    return (
      <div>
        <h1>Ride summary</h1>
        <pre>{JSON.stringify(summary, null, 2)}</pre>
      </div>
    )
  }
  if (!rental) return <p>You have no active ride.</p>

  return (
    <div>
      <h1>Your ride</h1>
      {error && <p role="alert">{error}</p>}

      <MapContainer
        center={position || [30.0444, 31.2357]}
        zoom={15}
        style={{ height: '350px', width: '100%' }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {position && <CircleMarker center={position} radius={10} />}
      </MapContainer>

      <h3>End ride</h3>
      <select value={stationId} onChange={(e) => setStationId(e.target.value)}>
        <option value="">Choose a station</option>
        {stations.map((s) => (
          <option key={s.station_id} value={s.station_id}>
            {s.name} ({s.available_bikes}/{s.dock_capacity})
          </option>
        ))}
      </select>
      <button onClick={handleEnd} disabled={ending}>
        {ending ? 'Ending...' : 'End ride'}
      </button>
    </div>
  )
}