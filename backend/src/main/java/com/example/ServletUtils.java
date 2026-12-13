package com.example;

import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import java.util.Locale;
import java.util.stream.Collectors;

import org.apache.commons.lang3.StringUtils;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.Diet;
import tinderBack.DietInfo;
import tinderBack.FoodTag;
import tinderBack.FoodTinder;
import tinderBack.Ingredient;
import tinderBack.Recipe;
import tinderBack.Profile;

public class ServletUtils {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Base64.Encoder BASE64_URL_ENCODER = Base64.getUrlEncoder().withoutPadding();


	public static String convertTagToJSON(FoodTag tag) {
		return String.format(
				"{\"id\": %d" +
				", \"title\": \"%s\"}", 
				tag.id(), tag.name());
	}
	
	public static String convertIngredientAsTagToJSON(Ingredient ingredient) {
		return String.format(
				"{\"id\": %d" +
				", \"title\": \"%s\"}", 
				ingredient.id(), ingredient.name());
	}
	
	public static String convertIngredientToJSON(Ingredient ingredient) {
		return String.format(
				"{\"id\": %d" +
				", \"title\": \"%s\"" +
				", \"amount\": %d" +
				", \"measure\": \"%s\"}", 
				ingredient.id(), ingredient.name(), 
				ingredient.amount(), ingredient.measure());
	}
	
	public static String convertRecipeToJSON(Recipe recipe) {
		return String.format(Locale.US,
                "{\"id\": %d" + 
                ", \"title\": \"%s\"" + 
                ", \"description\": \"%s\"" + 
                ", \"instruction\": %s" +
                ", \"image_url\": \"%s\"" +
                ", \"cookingTime\": %d" +
                ", \"rate\": %d" +
                ", \"calories\": %f" +
                ", \"proteins\": %f" +
                ", \"fats\": %f" +
                ", \"carbs\": %f" +
                ", \"difficulty\": %d" +
                ", \"favorite\": %b" + 
                ", \"ingredients\": %s" +
                ", \"tags\": %s}",
                recipe.recipeId(), recipe.name(),
                recipe.description(), recipe.instruction(),
                recipe.imagePath(), recipe.cookingTime(), 
                recipe.rate(), recipe.calories(), 
                recipe.proteins(), recipe.fats(), 
                recipe.carbs(), recipe.difficulty(),
                recipe.favorite(),
                StringUtils.join(
                		'[', 
                		recipe.ingredients().stream().map(
                				ingredient -> convertIngredientToJSON(ingredient))
                			.collect(Collectors.joining(", ")), 
                		']'),
                StringUtils.join(
                		'[', 
                		recipe.tags().stream().map(
                				tag -> convertTagToJSON(tag))
                			.collect(Collectors.joining(", ")), 
                		']')
                );
	}
	
	public static String convertDietToJSON(Diet diet) {
		return "{\"dayDiets\": %s}".formatted(
				StringUtils.join(
					'[', 
					diet.dayDiets().stream().map(day -> 
						StringUtils.join(
								'{',
								day.entrySet().stream().map(dayDiet -> 
									String.format(
											"\"%s\": %s", 
											dayDiet.getKey(), 
											StringUtils.join(
													'[', 
													dayDiet.getValue().stream().map(
															recipe -> convertRecipeToJSON(recipe)
														).collect(Collectors.joining(", ")), 
													']')
									)
								).collect(Collectors.joining(", ")), 
								'}'
						)
					).collect(Collectors.joining(", ")),
					']'
				));
	}
	
	public static String convertDietInfoToJSON(DietInfo dietInfo) {
		return String.format("{\"id\": %d" +
				", \"name\": \"%s\"" +
				", \"daysCount\": %d" +
				", \"mealsNames\": %s}",
				dietInfo.dietId(), dietInfo.dietName(),
				dietInfo.dayNumber(), 
				StringUtils.join(
						'[', 
						Arrays.stream(StringUtils.split(dietInfo.mealsNames(), ','))
							.map(name -> "\"%s\"".formatted(name))
							.collect(Collectors.joining(", ")), 
						']'));
	}
	
	public static String convertProfileToJSON(Profile profile) {
		return String.format(
	            "{\"name\": \"%s\"" + 
	            ", \"birthday\": \"%s\"" + 
	            ", \"sex\": %b" +
	            ", \"height\": %d" +
	            ", \"weight\": %d" +
	            ", \"email\": \"%s\"" +
	            ", \"excTags\": %s" + 
	            ", \"excIngs\": %s" +
	            ", \"incTags\": %s" + 
	            ", \"incIngs\": %s}",
	            profile.name(), profile.birthday(),
	            profile.gender(), profile.height(),
	            profile.weight(), profile.email(),
	            StringUtils.join(
	            		'[', 
	            		profile.excTags().stream().map(
	            				tag -> convertTagToJSON(tag))
	            			.collect(Collectors.joining(", ")), 
	            		']'),
	            StringUtils.join(
	            		'[', 
	            		profile.excIngs().stream().map(
	            				ingredient -> convertTagToJSON(ingredient))
	            			.collect(Collectors.joining(", ")), 
	            		']'),
	            StringUtils.join(
	            		'[', 
	            		profile.incTags().stream().map(
	            				tag -> convertTagToJSON(tag))
	            			.collect(Collectors.joining(", ")), 
	            		']'),
	            StringUtils.join(
	            		'[', 
	            		profile.incIngs().stream().map(
	            				ingredient -> convertTagToJSON(ingredient))
	            			.collect(Collectors.joining(", ")), 
	            		']'));
	}
	
    // public static String getCookie(String cookieName, Cookie[] cookies) {
    //     if (cookies != null) {
    //         for (Cookie cookie : cookies) {
    //             if (cookieName.equals(cookie.getName())) {
    //                 return cookie.getValue();
    //             }
    //         }
    //     }
    //     return null;
    // }

    public static String getToken(HttpServletRequest req, 
    		HttpServletResponse resp, int tokenLifeTime) {
        Cookie[] cookies = req.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if ("token".equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String token = BASE64_URL_ENCODER.encodeToString(randomBytes);
        Cookie tokenCookie = new Cookie("token", token);
        tokenCookie.setMaxAge(tokenLifeTime);
        tokenCookie.setPath("/");
        resp.addCookie(tokenCookie);
        return token;
    }
}
