package com.example;

import java.io.IOException;
import java.io.PrintWriter;
import java.util.List;
import java.util.stream.Collectors;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tinderBack.Recipe;
import tinderBack.TokenAccessException;
import tomcatIntegration.FTServlet;
import org.apache.commons.lang3.StringUtils;
import org.apache.commons.lang3.math.NumberUtils;

public class FavoriteServlet extends FTServlet {
	@Override 
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();
        try {
            String token = ServletUtils.getToken(req, resp, foodTinder.getTokenLifeTime());
            int offset = NumberUtils.toInt(req.getParameter("from"), 0);
            
            List<Recipe> favoriteRecipes = foodTinder.getFavorite(token, offset);

            String jsonOut = String.format(
            		"{\"state_flag\": 1, \"access_flag\": 1, \"recipes\": %s}", 
            		StringUtils.join('[', 
            				favoriteRecipes.stream().map(
            						recipe -> ServletUtils.convertRecipeToJSON(recipe))
            					.collect(Collectors.joining(", ")), 
            					']')
            		);
            out.print(jsonOut);
      
        } catch (FTException fte) {
            System.out.println("\nFavoriteServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": 0}");
            out.flush();
        } catch (TokenAccessException tae) {
            out.print("{\"state_flag\": 1, \"access_flag\": 0}");
        } finally {
            out.close();
        }
    }
    
}
