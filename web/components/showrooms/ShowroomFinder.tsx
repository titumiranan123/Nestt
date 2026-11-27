"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  HomePageArrowUpRightIcon,
  HomePageChevronDownIcon,
  HomePageDesignIcon,
  HomePageSearchIcon,
} from "@/components/home-page/nestt-furniture-home-page-icons";
import { homePageFont } from "@/lib/fonts";
import { ShowroomMap } from "./ShowroomMap";
import { areaDistance, type GeographicPoint, type Showroom } from "./showroom-data";

const customerServicePhone = "+8809678777777";

export function ShowroomFinder({ showrooms, sample }: { showrooms: Showroom[]; sample: boolean }) {
  const districts = [...new Set(showrooms.map((showroom) => showroom.district))].sort();
  const [district, setDistrict] = useState(districts.includes("Dhaka") ? "Dhaka" : "");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  const [origin, setOrigin] = useState<GeographicPoint>();
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const selectedHeading = useRef<HTMLHeadingElement>(null);

  const search = query.trim().toLowerCase().split(/\s+/);
  const results = showrooms.filter((showroom) => {
    const text = `${showroom.name} ${showroom.area}`.toLowerCase();
    return (!district || showroom.district === district) && search.every((term) => text.includes(term));
  });
  if (origin) {
    const distance = (showroom: Showroom) => showroom.coordinates
      ? areaDistance(origin, showroom.coordinates)
      : Number.MAX_VALUE;
    results.sort((first, second) => distance(first) - distance(second));
  }
  const selected = results.find((showroom) => showroom.id === selectedId) ?? results[0];

  function useMyLocation() {
    if (!showrooms.some((showroom) => showroom.coordinates)) {
      setLocationMessage("Distance sorting is available for showrooms with coordinates. You can still search by area.");
      return;
    }
    if (!navigator.geolocation) {
      setLocationMessage("Location is unavailable on this device. You can still search by area.");
      return;
    }

    setLocating(true);
    setLocationMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOrigin({ latitude: coords.latitude, longitude: coords.longitude });
        setSelectedId(undefined);
        setDistrict("");
        setLocationMessage(sample ? "Locations are sorted by distance to the sample areas." : "Showrooms with coordinates are sorted by distance.");
        setLocating(false);
      },
      (error) => {
        setLocationMessage(error.code === error.PERMISSION_DENIED
          ? "Location access is blocked. You can still search by area."
          : "We couldn’t find your location. You can still search by area.");
        setLocating(false);
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <main className={`showroom-page ${homePageFont.className}`}>
      <div className="showroom-shell">
        <section className="showroom-hero" aria-labelledby="showroom-title">
          <div className="showroom-hero-photo">
            <Image src="/assets/showrooms/interior.webp" alt="" fill preload sizes="(max-width: 700px) 100vw, 78vw" />
          </div>
          <div className="showroom-hero-content">
            <nav className="showroom-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Showrooms</span>
            </nav>
            <h1 id="showroom-title">Find a<br /><em>showroom.</em></h1>
            <p>See the pieces, feel the finishes, and find what fits your home.</p>
          </div>
          <form className="showroom-finder" aria-label="Find a showroom" role="search" onSubmit={(event) => event.preventDefault()}>
            <div className="showroom-field">
              <HomePageSearchIcon className="showroom-field-icon" />
              <div className="showroom-field-body">
                <label htmlFor="showroom-search">Search showrooms</label>
                <input
                  ref={searchInput}
                  id="showroom-search"
                  type="search"
                  autoComplete="off"
                  placeholder="Enter a neighbourhood or showroom"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            </div>
            <div className="showroom-field">
              <span className="showroom-district-icon" aria-hidden="true" />
              <div className="showroom-field-body">
                <label htmlFor="showroom-district">District</label>
                <div className="showroom-select">
                  <select id="showroom-district" value={district} onChange={(event) => setDistrict(event.target.value)}>
                    <option value="">All districts</option>
                    {districts.map((item) => <option key={item}>{item}</option>)}
                  </select>
                  <HomePageChevronDownIcon className="showroom-select-chevron" />
                </div>
              </div>
            </div>
            <button type="button" className="showroom-locate" onClick={useMyLocation} disabled={locating}>
              <span className="showroom-target-icon" aria-hidden="true" />
              {locating ? "Finding location…" : "Use my location"}
            </button>
          </form>
        </section>

        <section className="showroom-locator" aria-labelledby="showroom-results-title">
          <div role="status" className="showroom-location-message">{locationMessage}</div>
          <div className="showroom-section-top">
            <h2 id="showroom-results-title">{district ? `Showrooms in ${district}` : "Showrooms"}</h2>
            <p role="status">{results.length} {results.length === 1 ? "location" : "locations"}</p>
          </div>
          <div className="showroom-content-grid">
            <ShowroomMap showrooms={results} selected={selected} sample={sample} onSelect={setSelectedId} />
            <div className="showroom-results">
              {selected ? (
                <>
                  <article className="showroom-selected-card" aria-labelledby="selected-showroom-title">
                    <div className="showroom-selected-head">
                      <div className="showroom-selected-copy">
                        <div className="showroom-selected-label">
                          <span className="showroom-number">{selected.displayNumber}</span>Selected showroom
                        </div>
                        <h3 id="selected-showroom-title" tabIndex={-1} ref={selectedHeading}>{selected.name}</h3>
                        <div className="showroom-details">
                          <p>{selected.area}</p>
                          {selected.hours && <p>{selected.hours}</p>}
                        </div>
                      </div>
                      <div className="showroom-storefront">
                        <Image src="/assets/showrooms/storefront.webp" alt="" fill sizes="(max-width: 480px) 34vw, 210px" />
                      </div>
                    </div>
                    <div className="showroom-actions">
                      <a
                        href={selected.mapUrl || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selected.area)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Get directions to ${selected.area} (opens Google Maps in a new tab)`}
                      >
                        Get directions <HomePageArrowUpRightIcon className="showroom-action-icon" />
                      </a>
                      <a href={`tel:${selected.phone?.replace(/[^+\d]/g, "") || customerServicePhone}`}
                        aria-label={selected.phone ? `Call showroom ${selected.name}` : "Call Nestt customer service"}>
                        <HomePageDesignIcon name="phone" className="showroom-phone-icon" /> {selected.phone || sample ? "Call showroom" : "Call customer service"}
                      </a>
                    </div>
                  </article>
                  {results.filter((showroom) => showroom.id !== selected.id).map((showroom) => (
                    <button
                      className="showroom-result-card"
                      key={showroom.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(showroom.id);
                        requestAnimationFrame(() => selectedHeading.current?.focus({ preventScroll: true }));
                      }}
                    >
                      <span className="showroom-number">{showroom.displayNumber}</span>
                      <span><strong>{showroom.name}</strong><span className="showroom-area">{showroom.area}</span></span>
                      <HomePageChevronDownIcon className="showroom-result-chevron" />
                    </button>
                  ))}
                </>
              ) : (
                <div className="showroom-empty-results">
                  <h3>{showrooms.length ? "No showrooms found" : "No showrooms are listed yet"}</h3>
                  <p>{showrooms.length ? "Try a different district, area, or showroom name." : "Check back for showroom details."}</p>
                  {!!showrooms.length && <button type="button" onClick={() => { setQuery(""); setDistrict(""); searchInput.current?.focus(); }}>Clear filters</button>}
                </div>
              )}
            </div>
          </div>
          <p className="showroom-concept-note">{sample ? "Sample showroom details and imagery. Calls go to Nestt customer service." : "Showroom imagery is illustrative."}</p>
        </section>
      </div>
    </main>
  );
}
