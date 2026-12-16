import { CountryCard } from '../components/CountryCard';
import { useCountries } from '../hooks/useCountries';

export function HomePage() {
  const { list } = useCountries();
  return (
    <div className="page-container pt-6 md:pt-12">
      <title>Where in the world? | REST Countries</title>
      <h1 className="sr-only">Countries</h1>
      <ul className="card-grid mt-10 md:mt-12">
        {list.map((country) => (
          <li key={country.alpha3Code} className="w-full max-w-[16.5rem] justify-self-center md:max-w-none">
            <CountryCard country={country} />
          </li>
        ))}
      </ul>
    </div>
  );
}
