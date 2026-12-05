'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import {
  AddressSuggestion,
  ResolvedAddress,
  getPlacesStatus,
  newSessionToken,
  resolveAddress,
  suggestAddresses,
} from '@/lib/api/places';
import { cn } from '@/lib/utils';

interface AddressSearchProps {
  onSelect: (address: ResolvedAddress) => void;
}

// Asked once per page load and shared by every address card
let statusPromise: Promise<boolean> | null = null;
const suggestionsEnabled = () =>
  (statusPromise ??= getPlacesStatus()
    .then((s) => s.enabled === true)
    .catch(() => false));

/**
 * Optional address search that fills the fields below it. Typing the address
 * by hand always works: if suggestions are unavailable the box hides itself.
 */
export function AddressSearch({ onSelect }: AddressSearchProps) {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  // Hidden until core confirms suggestions are switched on
  const [unavailable, setUnavailable] = useState(true);
  const [notice, setNotice] = useState('');
  const sessionRef = useRef<string>('');
  const requestRef = useRef(0);

  useEffect(() => {
    let active = true;
    suggestionsEnabled().then((on) => active && setUnavailable(!on));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) return;
    const id = ++requestRef.current;
    // Debounce: one billed request per pause in typing, not per keystroke
    const timer = setTimeout(async () => {
      if (!sessionRef.current) sessionRef.current = newSessionToken();
      setLoading(true);
      try {
        const results = await suggestAddresses(text, sessionRef.current);
        if (id !== requestRef.current) return;
        setSuggestions(results);
        setActive(-1);
        setOpen(true);
      } catch {
        if (id === requestRef.current) setUnavailable(true);
      } finally {
        if (id === requestRef.current) setLoading(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const pick = async (s: AddressSuggestion) => {
    setOpen(false);
    setLoading(true);
    setNotice('');
    try {
      const address = await resolveAddress(s.placeId, sessionRef.current);
      onSelect(address);
      setQuery('');
      setSuggestions([]);
      setNotice(`Filled from “${address.formattedAddress || s.mainText}”. Check the fields below and add a landmark.`);
    } catch {
      setNotice('Couldn’t look up that address. Please type it in the fields below.');
    } finally {
      sessionRef.current = ''; // the session ends with the lookup
      setLoading(false);
    }
  };

  if (unavailable) return null;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      pick(suggestions[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="block text-sm font-medium text-gray-700 mb-1">
        Find address <span className="font-normal text-gray-500">(optional)</span>
      </label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
        <input
          id={`${listId}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length < 3) {
              setSuggestions([]);
              setOpen(false);
            }
          }}
          onKeyDown={onKeyDown}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Start typing a street, estate or building"
          className="w-full pl-9 pr-9 py-2 text-sm bg-surface border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" aria-hidden="true" />
        )}
      </div>

      {open && query.trim().length >= 3 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-surface shadow-lg"
        >
          {suggestions.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-gray-500">No matches. Type the address in the fields below.</li>
          ) : (
            suggestions.map((s, i) => (
              <li
                key={s.placeId}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
                className={cn(
                  'flex cursor-pointer items-start gap-2 px-3 py-2.5 text-sm',
                  i === active ? 'bg-gray-100' : 'hover:bg-gray-50'
                )}
              >
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-gray-900">{s.mainText}</span>
                  {s.secondaryText && <span className="block text-xs text-gray-500">{s.secondaryText}</span>}
                </span>
              </li>
            ))
          )}
        </ul>
      )}

      <p className="mt-1 text-xs text-gray-500" aria-live="polite">
        {notice || 'Fills the fields below with a map-accurate location. You can still edit everything.'}
      </p>
    </div>
  );
}
