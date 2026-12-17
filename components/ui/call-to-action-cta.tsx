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

interface CtaCardProps extends React.HTMLAttributes<HTMLDivElement> {
  imageSrc: string;
  imageAlt?: string;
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
      eyebrow,
      title,
      titleAccent,
      description,
      inputPlaceholder = "Dites-moi ce qui ne va pas avec votre lit…",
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
        {/* Photo d'Anne, cadrée à droite */}
        <img
          src={imageSrc}
          alt={imageAlt}
          className="absolute inset-0 h-full w-full object-cover object-right"
        />

        {/* Voile ivoire à gauche pour la lisibilité du texte (plein sur mobile) */}
        <div className="absolute inset-0 bg-[#F8F5EE]/90 md:bg-transparent md:bg-gradient-to-r md:from-[#F8F5EE] md:from-35% md:via-[#F8F5EE]/85 md:via-50% md:to-transparent md:to-70%" />

        <motion.div
          className="relative z-10 grid h-full min-h-[520px] grid-cols-1 items-center p-8 md:grid-cols-2 md:p-12 lg:p-16"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="flex flex-col items-start text-left">
            {eyebrow && (
              <motion.span
                className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-[#A68234]"
                variants={itemVariants}
              >
                {eyebrow}
              </motion.span>
            )}

            <motion.h2
              className="font-serif text-3xl font-medium leading-tight md:text-4xl lg:text-5xl"
              variants={itemVariants}
            >
              {title}
              {titleAccent && (
                <span className="mt-1 block italic text-[#A68234]">
                  {titleAccent}
                </span>
              )}
            </motion.h2>

            <motion.p
              className="mt-5 max-w-md text-base text-neutral-600 md:text-lg"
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
                className="h-12 flex-grow rounded-full border-[#D9D2C3] bg-white px-5 text-[#162442] placeholder:text-neutral-400 focus-visible:ring-[#A68234]"
              />
              <Button
                type="submit"
                size="lg"
                className="h-12 rounded-full bg-[#162442] px-6 text-[#F8F5EE] hover:bg-[#22355E]"
              >
                {buttonText}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </motion.form>

            {footnote && (
              <motion.p
                className="mt-4 text-sm text-neutral-500"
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
