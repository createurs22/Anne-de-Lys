"use client";

// Carte d'appel à l'action « Parler à Anne » — adaptée de CtaCard (21st.dev)
// à la charte Anne de Lys : ivoire, bleu nuit, or, titres en serif.
// À placer dans components/ui/call-to-action-cta.tsx

import * as React from "react";
import { motion, type Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VideoFond, type VideoAccueil } from "@/components/ui/video-fond";

interface CtaCardProps extends React.HTMLAttributes<HTMLDivElement> {
  imageSrc: string;
  imageAlt?: string;
  /** Mode vidéo optionnel : sans vidéo, la photo (imageSrc) reste le comportement par défaut. */
  video?: VideoAccueil;
  eyebrow?: string;
  title: string;
  titleAccent?: string;
  description: string;
  inputPlaceholder?: string;
  buttonText: string;
  footnote?: string;
  /** Reçoit le premier message du client, pour ouvrir le chat avec Anne. */
  onButtonClick?: (message: string) => void;
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden: { y: 16, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100, damping: 14 },
  },
};

const CtaCard = React.forwardRef<HTMLDivElement, CtaCardProps>(
  (
    {
      className,
      imageSrc,
      imageAlt = "",
      video,
      eyebrow,
      title,
      titleAccent,
      description,
      inputPlaceholder = "Qu'est-ce qui vous amène aujourd'hui ?",
      buttonText,
      footnote,
      onButtonClick,
      ...props
    },
    ref
  ) => {
    const [message, setMessage] = React.useState("");

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      onButtonClick?.(message.trim());
    };

    return (
      <div
        ref={ref}
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border border-border bg-ivory text-navy shadow-sm",
          "min-h-[520px]",
          className
        )}
        {...props}
      >
        {video ? (
          <>
            {/* Vidéo d'Anne : au-dessus du texte sur téléphone, en fond à droite sur ordinateur */}
            {/* La vidéo est décorative : la description reste portée par la section */}
            {imageAlt && <p className="sr-only">{imageAlt}</p>}
            <div className="relative aspect-[4/5] max-h-[42vh] w-full md:absolute md:inset-0 md:aspect-auto md:max-h-none">
              <VideoFond video={video} />
            </div>
            {/* Voile ivoire à gauche (ordinateur) pour la lisibilité du texte */}
            <div className="pointer-events-none absolute inset-0 hidden md:block md:bg-gradient-to-r md:from-[#F8F5EE] md:from-35% md:via-[#F8F5EE]/85 md:via-50% md:to-transparent md:to-70%" />
          </>
        ) : (
          <>
            {/* Photo d'Anne, cadrée à droite */}
            <img
              src={imageSrc}
              alt={imageAlt}
              className="absolute inset-0 h-full w-full object-cover object-right"
            />

            {/* Voile ivoire à gauche pour la lisibilité du texte (plein sur mobile) */}
            <div className="absolute inset-0 bg-[#F8F5EE]/90 md:bg-transparent md:bg-gradient-to-r md:from-[#F8F5EE] md:from-35% md:via-[#F8F5EE]/85 md:via-50% md:to-transparent md:to-70%" />
          </>
        )}

        <motion.div
          className={cn(
            "relative z-10 grid h-full grid-cols-1 items-center p-8 md:grid-cols-2 md:p-12 lg:p-16",
            video ? "pointer-events-none md:min-h-[520px] [&_form]:pointer-events-auto" : "min-h-[520px]"
          )}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="flex flex-col items-start text-left">
            {eyebrow && (
              <motion.span
                className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-gold-deep"
                variants={itemVariants}
              >
                {eyebrow}
              </motion.span>
            )}

            {/* Le titre de l'accueil est le H1 de la page (bêta test du 20/12/2026), sans changer son apparence. */}
            <motion.h1
              className="font-serif text-4xl font-medium leading-[1.1] md:text-5xl lg:text-6xl"
              variants={itemVariants}
            >
              {title}
              {titleAccent && (
                <span className="mt-1 block italic text-gold">
                  {titleAccent}
                </span>
              )}
            </motion.h1>

            <motion.p
              className="mt-5 max-w-md text-base text-graphite md:text-lg"
              variants={itemVariants}
            >
              {description}
            </motion.p>

            <motion.form
              onSubmit={handleSubmit}
              className="mt-8 flex w-full max-w-lg flex-col gap-3 sm:flex-row"
              variants={itemVariants}
            >
              <Input
                type="text"
                placeholder={inputPlaceholder}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                aria-label={inputPlaceholder}
                className="h-12 flex-grow rounded-full border-input bg-white px-5 text-navy placeholder:text-neutral-400 focus-visible:ring-gold"
              />
              <Button
                type="submit"
                size="lg"
                className="h-12 rounded-full bg-navy px-6 text-ivory hover:bg-[#22355E]"
              >
                {buttonText}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </motion.form>

            {footnote && (
              <motion.p
                className="mt-4 text-sm text-graphite"
                variants={itemVariants}
              >
                {footnote}
              </motion.p>
            )}
          </div>
        </motion.div>
      </div>
    );
  }
);

CtaCard.displayName = "CtaCard";

export { CtaCard };
