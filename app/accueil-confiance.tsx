import { TELEPHONE_CONSEILLER } from "@/lib/contact";
import Image from "next/image";
import Link from "next/link";

// Sections de confiance de la page d'accueil : qui est Anne, les maisons
// avec lesquelles elle travaille, et ses engagements.

const eyebrow = "text-[11px] font-medium uppercase tracking-[0.22em] text-gold-deep";

export function QuiEstAnne() {
  return (
    <section className="bg-ivory px-6 py-20 md:px-8 md:py-28">
      <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[280px_1fr] md:gap-16">
        <div className="mx-auto w-56 md:w-full">
          <div className="relative aspect-square overflow-hidden rounded-full border border-linen shadow-[0_20px_60px_-30px_rgba(22,36,66,0.45)]">
            <Image
              src="/anne-avatar.png"
              alt="Portrait d'Anne de Lys, conseillère literie IA"
              fill
              sizes="(min-width: 768px) 280px, 224px"
              className="object-cover"
            />
          </div>
          <p className="mt-5 text-center font-serif text-2xl text-navy">
            Anne <i>de</i> Lys
          </p>
          <p className="mt-1 text-center text-xs text-graphite">Conseillère literie · intelligence artificielle</p>
        </div>

        <div>
          <p className={eyebrow}>Qui est Anne</p>
          <h2 className="mt-4 font-serif text-4xl leading-tight text-navy md:text-5xl">
            Une conseillère qui parle franchement.
          </h2>
          <div className="mt-6 space-y-4 text-[17px] leading-relaxed text-graphite">
            <p>
              Anne a été formée par des spécialistes de la literie qui cumulent 25 ans en boutiques de marque. Elle
              connaît chaque matelas, chaque sommier, chaque oreiller qu&apos;elle vous propose, au centimètre et à
              l&apos;euro près.
            </p>
            <p>
              Elle vous pose quelques questions, une à la fois, puis compose votre lit avec vous. Elle vous dit ce que
              vous gagnez à monter en gamme, et aussi quand ça n&apos;en vaut pas la peine.
            </p>
          </div>
          <blockquote className="mt-8 border-l-2 border-gold pl-5 font-serif text-2xl italic leading-snug text-navy">
            « Ce serait de l&apos;argent mal dépensé, je préfère vous le dire. »
          </blockquote>
          <p className="mt-6 text-sm text-graphite">
            {/* Pas de visio : un numéro de téléphone pour l'instant (Alex, 20/12/2026, 13 h 20). */}
            Anne est une intelligence artificielle. Vous préférez parler à quelqu&apos;un ? Appelez un conseiller au{" "}
            <a href={`tel:${TELEPHONE_CONSEILLER.lien}`} className="whitespace-nowrap underline underline-offset-2">
              {TELEPHONE_CONSEILLER.affiche}
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

const MAISONS = [
  {
    nom: "Epeda",
    logo: { src: "/marques/epeda.png", h: "h-16" },
    metier: "Literie",
    texte: "Les ressorts ensachés cousus un par un, la référence du haut de gamme. Atelier à Criquebeuf-sur-Seine, en Normandie.",
  },
  {
    nom: "Bultex",
    bientot: true, // aucun produit au catalogue du site (20/12/2026)
    logo: { src: "/marques/bultex.png", h: "h-[72px]" },
    metier: "Literie",
    texte: "La mousse haute résilience qui garde sa tenue nuit après nuit. Fabriqués à Noyen-sur-Sarthe.",
  },
  {
    nom: "Mérinos",
    bientot: true, // un seul sommier 90 × 200 au catalogue de test, aucun matelas (20/12/2026)
    logo: { src: "/marques/merinos.png", h: "h-[72px]" },
    metier: "Literie",
    texte: "Des lits simples et bien faits, pour un premier grand lit comme pour la chambre d'amis. Fabriqués à Vesoul, en Haute-Saône.",
  },
  {
    nom: "Drouault",
    logo: { src: "/marques/drouault.png", h: "h-[68px]" },
    metier: "Oreillers, couettes, surmatelas",
    texte: "Une manufacture du Mans depuis 1850, Entreprise du Patrimoine Vivant. Le confort des grands hôtels.",
  },
  {
    nom: "Anne de Solène",
    logo: { src: "/marques/anne-de-solene.png", h: "h-9" },
    metier: "Linge de lit",
    texte: "Héritière d'une filature vosgienne fondée en 1906 : percales, satins de coton et lin lavé.",
  },
];

export function MaisonsAnne({ avecLogos = false }: { avecLogos?: boolean }) {
  return (
    <section className="border-t border-linen bg-white px-6 py-20 md:px-8 md:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className={eyebrow}>Les maisons d&apos;Anne</p>
          <h2 className="mt-4 font-serif text-4xl leading-tight text-navy md:text-5xl">
            Cinq maisons françaises, choisies pour leur savoir-faire.
          </h2>
          <p className="mt-5 text-[17px] leading-relaxed text-graphite">
            Anne ne vous propose que des marques qu&apos;elle connaît par cœur.
          </p>
        </div>

        <ul className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-linen bg-linen sm:grid-cols-2 lg:grid-cols-5">
          {MAISONS.map((m) => (
            <li key={m.nom} className="flex flex-col bg-white p-7">
              {avecLogos ? (
                <div className="flex h-20 items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.logo.src} alt={m.nom} className={`${m.logo.h} w-auto max-w-full object-contain`} />
                </div>
              ) : (
                <p className="font-serif text-[26px] uppercase leading-none tracking-[0.12em] text-navy">{m.nom}</p>
              )}
              <span className="mt-4 h-px w-8 bg-gold" aria-hidden />
              <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.18em] text-gold-deep">{m.metier}</p>
              <p className="mt-3 text-sm leading-relaxed text-graphite">{m.texte}</p>
              {"bientot" in m && m.bientot && <p className="mt-auto pt-3 text-xs text-gold-deep">Bientôt chez Anne</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const ENGAGEMENTS = [
  // Proposition du bêta test du 20/12 (cohérente avec le prix d'Anne du 18/12) : à valider par Alex et le juriste.
  { titre: "Le prix d'Anne", texte: "Négocié directement avec les fabricants. Pas de fausse promotion, pas de prix gonflé pour faire croire à une remise." },
  { titre: "100 nuits pour l'adopter", texte: "Votre matelas ne vous convient pas ? Anne organise l'échange." },
  { titre: "Installé chez vous", texte: "Livraison offerte au pied de l'immeuble. Installation dans la chambre et reprise de l'ancien lit en option." },
  { titre: "Un suivi jusqu'au bout", texte: "Garanties, SAV, questions après l'achat : Anne reste votre interlocutrice." },
];

export function EngagementsAnne() {
  return (
    <section className="bg-navy px-6 py-20 text-ivory md:px-8 md:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-gold-light">Ses engagements</p>
        <h2 className="mt-4 max-w-2xl font-serif text-4xl leading-tight md:text-5xl">
          Choisir, payer le bon prix, être livré : elle s&apos;occupe de tout.
        </h2>
        <ul className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {ENGAGEMENTS.map((e) => (
            <li key={e.titre} className="border-t border-gold-light/40 pt-6">
              <p className="font-serif text-2xl text-ivory">{e.titre}</p>
              <p className="mt-3 text-sm leading-relaxed text-ivory/75">{e.texte}</p>
            </li>
          ))}
        </ul>
        <div className="mt-16">
          <Link
            href="/chat"
            className="inline-flex items-center rounded-full bg-ivory px-7 py-3.5 text-[15px] font-medium text-navy transition hover:bg-white"
          >
            Parler à Anne
          </Link>
        </div>
      </div>
    </section>
  );
}
