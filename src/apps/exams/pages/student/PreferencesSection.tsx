"use client";

interface PreferencesSectionProps {
  preferredCategories: string[];
  allCategories: string[];
  isEditing: boolean;
  onToggle: (category: string) => void;
}

export default function PreferencesSection({
  preferredCategories,
  allCategories,
  isEditing,
  onToggle,
}: PreferencesSectionProps) {
  return (
    <fieldset className="border-0 p-0 m-0">
      <legend className="block text-sm font-medium text-black mb-2 p-0">
        Exam Category Preferences
      </legend>
      <p className="text-xs text-gray-500 mb-3">
        Select the exam categories you're interested in. You'll receive
        notifications about new content in these categories. Choosing
        exactly one category filters the department list below.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {allCategories.map((category) => {
          const checked = preferredCategories.includes(category);
          return (
            <label
              key={category}
              className={`flex items-center gap-2 p-2.5 rounded-lg border-2 text-xs font-medium transition cursor-pointer ${
                checked
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-gray-300 bg-white text-gray-700 hover:border-primary'
              } ${!isEditing ? 'cursor-default' : 'cursor-pointer'}`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => isEditing && onToggle(category)}
                disabled={!isEditing}
                className="w-3.5 h-3.5 accent-primary"
              />
              {category}
            </label>
          );
        })}
      </div>
      <p className="text-xs text-primary mt-2">
        <strong>{preferredCategories.length}</strong> categories selected
      </p>
    </fieldset>
  );
}
