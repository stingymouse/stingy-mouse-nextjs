type PolicyHtmlProps = {
  html: string;
};

export function PolicyHtml({ html }: PolicyHtmlProps) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
