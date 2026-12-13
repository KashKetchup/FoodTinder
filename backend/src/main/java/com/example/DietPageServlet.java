package com.example;

import tinderBack.Diet;
import tinderBack.FTException;
import tinderBack.DietUpdate;
import tinderBack.TokenAccessException;
import org.apache.commons.lang3.math.NumberUtils;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.DietFullUpdate;

import java.util.List;

import java.io.IOException;
import java.io.PrintWriter;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tomcatIntegration.*;

public class DietPageServlet extends FTServlet{

    private final ObjectMapper objectMapper = new ObjectMapper();
    
    @Override 
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {

        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        //Отправляем запрос к БД и парсим ответ, затем отправляем на React

        PrintWriter out = resp.getWriter();

        try {
            String token = ServletUtils.getToken(req, resp, foodTinder.getTokenLifeTime());
            int dietId = NumberUtils.toInt(req.getParameter("id"), 0);
        	Diet diet = foodTinder.getDiet(token, dietId);
        	if (diet == null) {
        		out.print("{\"state_flag\": 1, \"access_flag\": 2}");
        	} else {
        		out.print("{\"state_flag\": 1, \"access_flag\": 1, \"diet\": %s}".formatted(
        				ServletUtils.convertDietToJSON(diet)));
        	}
            /*
             * Преобразование рационов в массив объектов JSON
             * Реализуется как StringUtils.join('[', str, ']'), где
             * str формируется из recipes с помощью Stream API с разделителями ", "
             */
            
            out.flush();
        } catch (FTException e) {
            System.out.println("\nDietsServlet: Error while accessing to FoodTinder:\n" + e.getMessage());
	        out.print("{\"state_flag\": 0}");
	        out.flush();
        } catch (NumberFormatException nfe) {
            System.out.println("\nDietsServlet: Unable to determine ID:\n" + nfe.getMessage());
        } catch (TokenAccessException tae) {
	        out.print("{\"state_flag\": 1, \"access_flag\": 0}");
	    } finally {
	        out.close();
	    }
    }
    
    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
    	req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();

        DietFullUpdate periodDietUpdate = objectMapper.readValue(
        		req.getInputStream(), DietFullUpdate.class);
        List<String> newMealsNames = periodDietUpdate.mealsNames();
        DietUpdate periodUpdate = periodDietUpdate.dietUpdate();
        boolean isDelete = periodDietUpdate.isDelete();
        try {
        	String token = ServletUtils.getToken(req, resp, foodTinder.getTokenLifeTime());
            if (foodTinder.updateDiet(token, newMealsNames, periodUpdate, isDelete)) {
                out.print("{\"state_flag\": 1, \"update_flag\": 1}");
            } else {
                out.print("{\"state_flag\": 1, \"update_flag\": 0}");
            }
        } catch (IllegalArgumentException iae) {
            System.out.println("\nLikeServlet: Incorrect period info or operation:\n" 
                + iae.getMessage());
            out.print("{\"state_flag\": 0}");
            out.flush();
        } catch (TokenAccessException tae) {
            out.print("{\"state_flag\": 1, \"access_flag\": 0}");
        } catch (FTException e) {
            System.out.println("\nLikeServlet: Incorrect period info or operation:\n" 
                    + e.getMessage());
                out.print("{\"state_flag\": 0}");
		} finally {
            out.close();
        }
    }
}

