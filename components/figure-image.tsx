import Image from "next/image";

type FigureImageProps = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

export function FigureImage({ src, alt, caption, width, height }: FigureImageProps) {
  return (
    <figure className="flex flex-col gap-2">
      <Image src={src} alt={alt} width={width} height={height} className="h-auto max-w-full rounded-lg" />
      <figcaption className="text-sm text-zinc-500 dark:text-zinc-400">{caption}</figcaption>
    </figure>
  );
}
