package dto;

import java.util.List;

import tinderBack.DietUpdate;

public record DietFullUpdate(List<String> mealsNames, 
		DietUpdate dietUpdate, boolean isDelete) {}
