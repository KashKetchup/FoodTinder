package tinderBack;

import java.util.List;
import java.util.Map;

public record Diet(Map<String, List<Recipe>> dayDiets) {}
