export interface Profile {
  name: string;
  birthday: string;
  sex: boolean;
  height: number;
  weight: number;
  email: string;
  excTags: Tag[];
  excIngs: Tag[];
  incTags: Tag[];
  incIngs: Tag[];
}

export interface Diet {
  dayDiets: Record<string, Recipe[]>[];
}

export interface DietInfo {
  id: number;
  name: string;
  daysCount: number;
  mealsNames: string[];
}

export interface Recipe {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  cookingTime: number;
  rate: number;
  calories: number;
  proteins: number;
  fats: number;
  carbs: number;
  difficulty: number;
  instruction: InstructionStep[];
  ingredients: Ingredient[];
  tags: Tag[];
  favorite: boolean;
}

export interface Tag {
    id: number;
    title: string;
}

export interface Ingredient {
    id: number;
    title: string;
    amount: number;
    measure: string;
}

export interface InstructionStep {
    title: string;
    text: string;
    photo: string;
}

export interface FiltersValues {
    incIngs: Tag[],
    incTags: Tag[],
    excIngs: Tag[],
    excTags: Tag[],
}
