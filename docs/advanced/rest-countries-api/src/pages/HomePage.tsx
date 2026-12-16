import { useCountries } from '../hooks/useCountries';

/** Placeholder for T1.3: proves the loader data arrives. The cards come in T1.4. */
export function HomePage() {
  const { list } = useCountries();
  return (
    <div className="page-container pt-6 md:pt-12">
      <title>Where in the world? | REST Countries</title>
      <h1 className="text-2xl font-extrabold">{list.length} countries</h1>
    </div>
  );
}
