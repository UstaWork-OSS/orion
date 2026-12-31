'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import { useCopy } from '@/components/LangProvider';

type Props = { open: boolean; onClose: () => void; done: string; children: ReactNode };

/** The filters on a small screen, in a modal slide-over. */
export function FilterDrawer({ open, onClose, done, children }: Props) {
  const { shop } = useCopy();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="drawer shop-drawer"
      aria-labelledby="shop-drawer-title"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="drawer-header">
        <h2 id="shop-drawer-title">{shop.filters}</h2>
        <button type="button" className="btn btn-ghost btn-icon" aria-label={shop.closeFilters} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className="drawer-body shop-drawer-body">
        {open ? children : null}
        <button type="button" className="btn btn-primary btn-block" onClick={onClose}>{done}</button>
      </div>
    </dialog>
  );
}
