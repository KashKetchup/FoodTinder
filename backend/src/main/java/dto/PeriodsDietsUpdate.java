package dto;

import java.util.List;

import tinderBack.PeriodUpdate;

public record PeriodsDietsUpdate(List<String> mealsNames, 
		PeriodUpdate periodUpdate, boolean isDelete) {}
