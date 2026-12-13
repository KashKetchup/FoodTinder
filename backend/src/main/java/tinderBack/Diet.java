package tinderBack;

import java.util.List;
import java.util.Map;

public record Diet(List<Map<String, List<Recipe>>> dayDiets) {}
