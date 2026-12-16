import React from 'react';
import MermaidZoomWrapper, { MERMAID_DIAGRAM_CLASS } from './MermaidZoomWrapper';

/**
 * A Mermaid diagram that plugins/pele/remarkPlugin.js rendered to SVG at
 * build time. The plugin replaces each ```mermaid code block with this
 * element, so authors never write it by hand. The SVG is trusted build output
 * from our own docs source.
 */
export default function MermaidDiagram({ svg }: { svg: string }): JSX.Element {
  return (
    <MermaidZoomWrapper>
      <div className={MERMAID_DIAGRAM_CLASS} dangerouslySetInnerHTML={{ __html: svg }} />
    </MermaidZoomWrapper>
  );
}
