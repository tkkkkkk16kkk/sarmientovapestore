import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-zinc-950 px-6 text-center text-white">
      <div className="absolute -left-20 top-10 h-96 w-96 rounded-full bg-fuchsia-600/30 blur-3xl" />
      <div className="absolute -right-20 bottom-10 h-96 w-96 rounded-full bg-cyan-500/30 blur-3xl" />
      <div className="relative">
        <p className="bg-gradient-to-r from-fuchsia-400 via-white to-cyan-400 bg-clip-text text-8xl font-black text-transparent sm:text-9xl">
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold sm:text-3xl">Esta página se esfumó 💨</h1>
        <p className="mt-2 text-zinc-400">No encontramos lo que buscabas.</p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-full bg-gradient-to-r from-fuchsia-600 to-cyan-500 px-8 py-3 font-semibold"
        >
          Volver a la tienda
        </Link>
      </div>
    </main>
  );
}