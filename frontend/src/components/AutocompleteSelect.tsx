import { useState, FocusEvent, useEffect } from "react";

interface AutocompleteSelectProps {
    allTagsList: string[];
    defaultTag: string;
    sectionTitle: string;
    sectionDescription: string;
    inputPlaceholder: string;
    onSelect: (tag: string) => void;
}

export function AutocompleteSelect({ 
    allTagsList, defaultTag,
    sectionTitle, sectionDescription,
    inputPlaceholder, onSelect } : AutocompleteSelectProps) {
    const [openHint, setOpenHint] = useState(false);
    const [selectInput, setSelectInput] = useState<string>(defaultTag);

    const filteredSuggestions = allTagsList.slice(0, 5);

    const handleSelectInput = (input: string) => {
        const tagTitle = input.trim().toLowerCase();
        const tagValue = allTagsList.find(
            (tag) => tag.toLowerCase() === tagTitle);
        if (tagValue) {
            onSelect(tagValue);
        } else {
            onSelect(input);
        }
    };

    const handleSelect = (tag: string) => {
        if (tag) {
            onSelect(tag);
            setSelectInput(tag);
        } else {
            setSelectInput(defaultTag);
        }
        setOpenHint(false);
    };

    const handleBlur = (e: FocusEvent<HTMLElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            setOpenHint(false);
        }
    };

    useEffect(() => {
        handleSelectInput(selectInput);
    }, [selectInput]);

    return (
        <section className="select-section"
            onBlur={(e) => handleBlur(e)}>
          <h2 className="section-title">{sectionTitle}</h2>
          <p className="section-description">{sectionDescription}</p>
          
          <input
            type="text"
            className="filter-input"
            placeholder={`${inputPlaceholder}`}
            value={selectInput}
            onChange={(e) => setSelectInput(e.target.value)}
            onFocus={() => setOpenHint(true)}  />
          {openHint && filteredSuggestions.length > 0 && (
            <ul className="hint-list">
            {filteredSuggestions.map((tag) => (
                <li key={tag}
                    className="hint-option"
                    tabIndex={-1}
                    onClick={() => handleSelect(tag)} >
                    {tag}
                </li>
            ))}
            </ul>
        )}
        </section>
    );
}