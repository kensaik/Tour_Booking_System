interface TextPageProps {
  title: string;
  sections: { heading: string; paragraphs: string[] }[];
}

export default function TextPage({ title, sections }: TextPageProps) {
  return (
    <div className="min-h-screen pt-28 pb-16">
      <div className="max-w-3xl mx-auto px-4 md:px-8">
        <h1 className="text-3xl font-bold text-on-surface mb-8">{title}</h1>
        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-xl font-semibold text-on-surface mb-2">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="text-on-surface-variant leading-relaxed mb-2">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
