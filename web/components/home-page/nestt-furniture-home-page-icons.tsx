type HomePageIconProps = { className?: string };

export function HomePageDesignIcon({ name, className = "" }: HomePageIconProps & { name: string }) {
  return <img aria-hidden="true" alt="" src={`/assets/figma-home/icons/${name}.svg`} className={`shrink-0 ${className}`} />;
}

export function HomePageArrowRightIcon({ className = "size-4" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 20 20"><path d="M3 10h13M11 5l5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /></svg>;
}

export function HomePageArrowUpRightIcon({ className = "size-4" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 20 20"><path d="M5 15 15 5M7 5h8v8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /></svg>;
}

export function HomePageChevronDownIcon({ className = "size-4" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 20 20"><path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /></svg>;
}

export function HomePageSearchIcon({ className = "size-5" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24"><circle cx="10.75" cy="10.75" r="6.75" stroke="currentColor" strokeWidth="1.5" /><path d="m16 16 4.5 4.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" /></svg>;
}

export function HomePageUserIcon({ className = "size-5" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.5" /><path d="M5.5 20c.5-3.1 3-5 6.5-5s6 1.9 6.5 5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" /></svg>;
}

export function HomePageBagIcon({ className = "size-5" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24"><path d="M5.5 8.5h13l1 11h-15l1-11Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" /><path d="M9 9V6.75a3 3 0 0 1 6 0V9" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" /></svg>;
}

export function HomePageHeartIcon({ className = "size-5" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24"><path d="M20.8 8.8c0 5.2-8.8 10.1-8.8 10.1S3.2 14 3.2 8.8A4.3 4.3 0 0 1 7.5 4.5c1.8 0 3.4 1.1 4.5 2.5 1.1-1.4 2.7-2.5 4.5-2.5a4.3 4.3 0 0 1 4.3 4.3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" /></svg>;
}

export function HomePageMenuIcon({ className = "size-5" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" /></svg>;
}

export function HomePagePlayIcon({ className = "size-4" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 20 20"><path d="m7 4 9 6-9 6V4Z" /></svg>;
}

export function HomePageStarIcon({ className = "size-3.5" }: HomePageIconProps) {
  return <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 20 20"><path d="m10 2.5 2.3 4.7 5.2.8-3.8 3.7.9 5.2-4.6-2.4-4.6 2.4.9-5.2-3.8-3.7 5.2-.8L10 2.5Z" /></svg>;
}
