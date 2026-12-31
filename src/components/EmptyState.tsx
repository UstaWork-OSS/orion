import { useId, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';

type Props = {
  title: string;
  body?: string;
  action?: ReactNode;
};

/** What a list or a screen shows while it has nothing yet. */
export function EmptyState({ title, body, action }: Props) {
  const id = useId();
  return (
    <section className="empty-state" aria-labelledby={id}>
      <span className="empty-icon"><Icon name="bag" size={24} /></span>
      <h3 id={id}>{title}</h3>
      {body ? <p>{body}</p> : null}
      {action}
    </section>
  );
}
