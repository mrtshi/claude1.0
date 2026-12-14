import "../styles/globals.css";
import Snowfall from "../components/Snowfall";

export default function App({ Component, pageProps }) {
  return (
    <>
      <Snowfall />
      <Component {...pageProps} />
    </>
  );
}
