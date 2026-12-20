'use client';

import { Accordion } from 'react-bootstrap';
import { BsCheck2 } from 'react-icons/bs';

export function SyllabusAccordion({ modules }: { modules: { id: string; title: string; topics: { id: string; title: string }[] }[] }) {
  return (
    <Accordion defaultActiveKey={modules[0]?.id} alwaysOpen className="syllabus-accordion">
      {modules.map((m, i) => (
        <Accordion.Item eventKey={m.id} key={m.id}>
          <Accordion.Header>
            <span className="module-no">{String(i + 1).padStart(2, '0')}</span>
            <span>{m.title}</span>
            <span className="topic-count">{m.topics.length} topics</span>
          </Accordion.Header>
          <Accordion.Body>
            <ul className="check-list">
              {m.topics.map((t) => (
                <li key={t.id}>
                  <BsCheck2 /> {t.title}
                </li>
              ))}
            </ul>
          </Accordion.Body>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}

export function FaqAccordion({ faqs }: { faqs: { question: string; answer: string }[] }) {
  return (
    <Accordion className="syllabus-accordion">
      {faqs.map((f, i) => (
        <Accordion.Item eventKey={String(i)} key={i}>
          <Accordion.Header>{f.question}</Accordion.Header>
          <Accordion.Body className="text-muted">{f.answer}</Accordion.Body>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
