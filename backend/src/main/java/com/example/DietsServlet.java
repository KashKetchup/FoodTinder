package com.example;

import tinderBack.Diet;
import tinderBack.FTException;
import tinderBack.Period;
import tinderBack.PeriodUpdate;
import tinderBack.Recipe;
import tinderBack.TokenAccessException;

import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

import org.apache.commons.lang3.StringUtils;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.LoginRequest;
import dto.PeriodsDietsUpdate;

import java.util.List;

import java.io.IOException;
import java.io.PrintWriter;
import java.security.NoSuchAlgorithmException;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tomcatIntegration.*;

public class DietsServlet extends FTServlet{

    private final ObjectMapper objectMapper = new ObjectMapper();
    
    @Override 
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {

        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        //Отправляем запрос к БД и парсим ответ, затем отправляем на React

        PrintWriter out = resp.getWriter();

        try {
            String token = ServletUtils.getToken(req);
            if (token.equals(null)) {
                token = ServletUtils.freeTokenForEveryone();
                Cookie tokenCookie = new Cookie("token", token);
                tokenCookie.setMaxAge(foodTinder.getTokenLifeTime());
                tokenCookie.setPath("/");
                resp.addCookie(tokenCookie);
            }

            List<String> mealsNames = foodTinder.getMealsNames(token);
            List<Period> periods = foodTinder.getPeriods(token);
            /*
             * Преобразование рационов в массив объектов JSON
             * Реализуется как StringUtils.join('[', str, ']'), где
             * str формируется из recipes с помощью Stream API с разделителями ", "
             */
            out.print(String.format(
            		"{\"mealsNames\": %s" +
            		", \"periods\": %s}",
            		StringUtils.join(
            				'[', 
            				mealsNames.stream().map(
            						mealName -> StringUtils.join(
            								"\"", 
            								mealName, 
            								"\""))
            					.collect(Collectors.joining(", ")), 
            				']'),
            		StringUtils.join(
            				'[', 
            				periods.stream().map(
            						period -> ServletUtils.convertPeriodToJSON(period))
            					.collect(Collectors.joining(", ")), 
            				']')
            		));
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

        PeriodsDietsUpdate periodDietUpdate = objectMapper.readValue(
        		req.getInputStream(), PeriodsDietsUpdate.class);
        List<String> newMealsNames = periodDietUpdate.mealsNames();
        PeriodUpdate periodUpdate = periodDietUpdate.periodUpdate();
        boolean isDelete = periodDietUpdate.isDelete();
        try {
        	String token = ServletUtils.getToken(req);
            if (foodTinder.updatePeriods(token, newMealsNames, periodUpdate, isDelete)) {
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
        } finally {
            out.close();
        }
    }
}

