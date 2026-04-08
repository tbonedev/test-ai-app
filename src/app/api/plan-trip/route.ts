import { GoogleGenAI, Type } from "@google/genai";

const tripPlanResponseSchema = {
  type: Type.OBJECT,
  properties: {
    tripTitle: {
      type: Type.STRING,
      description: "A creative, descriptive title for the trip plan",
    },
    locations: {
      type: Type.ARRAY,
      description: "All cities/locations in the trip with detailed info",
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "City or location name, consistent across all routes",
          },
          type: {
            type: Type.STRING,
            enum: ["origin", "destination", "layover", "hub"],
            description:
              "Role of this location: origin=starting point, destination=main stop, layover=brief transit, hub=connection point",
          },
          country: {
            type: Type.STRING,
            description: "Country name where this location is situated",
          },
          stayDuration: {
            type: Type.NUMBER,
            description:
              "Recommended number of nights to stay at this location",
          },
          hotels: {
            type: Type.ARRAY,
            description:
              "2-3 hotel recommendations across budget tiers for this location",
            items: {
              type: Type.OBJECT,
              properties: {
                name: {
                  type: Type.STRING,
                  description:
                    "Real, well-known hotel or hostel property name",
                },
                tier: {
                  type: Type.STRING,
                  enum: ["budget", "mid", "luxury"],
                  description:
                    "Price tier: budget=hostel/guesthouse, mid=3-star, luxury=4-5 star",
                },
                pricePerNight: {
                  type: Type.NUMBER,
                  description:
                    "Realistic 2026 nightly rate in the specified currency",
                },
                currency: {
                  type: Type.STRING,
                  description: "Currency code for the price (e.g. USD, EUR)",
                },
                rating: {
                  type: Type.NUMBER,
                  description: "Guest rating out of 5.0 (e.g. 4.3)",
                },
                bookingSource: {
                  type: Type.STRING,
                  description:
                    "Primary booking platform: Booking.com, Airbnb, Hostelworld, Expedia, Agoda, Hotels.com, or Direct",
                },
                neighborhood: {
                  type: Type.STRING,
                  description:
                    "District or neighborhood where the hotel is located",
                },
                highlights: {
                  type: Type.ARRAY,
                  description: "2-3 key selling points of this property",
                  items: {
                    type: Type.STRING,
                    description: "A concise selling point or feature",
                  },
                },
              },
              required: [
                "name",
                "tier",
                "pricePerNight",
                "currency",
                "rating",
                "bookingSource",
                "neighborhood",
                "highlights",
              ],
              propertyOrdering: [
                "name",
                "tier",
                "pricePerNight",
                "currency",
                "rating",
                "bookingSource",
                "neighborhood",
                "highlights",
              ],
            },
          },
          localTransport: {
            type: Type.ARRAY,
            description:
              "2-4 local transport options with realistic local prices",
            items: {
              type: Type.OBJECT,
              properties: {
                mode: {
                  type: Type.STRING,
                  enum: [
                    "metro",
                    "taxi",
                    "bus",
                    "rideshare",
                    "tram",
                    "ferry",
                  ],
                  description: "Type of local transport available",
                },
                averageCost: {
                  type: Type.NUMBER,
                  description:
                    "Average cost per single trip in local currency",
                },
                dayPass: {
                  type: Type.NUMBER,
                  nullable: true,
                  description:
                    "Cost of a day pass if available, null if no day pass exists for this mode",
                },
                currency: {
                  type: Type.STRING,
                  description: "Local currency code for transport costs",
                },
                description: {
                  type: Type.STRING,
                  description:
                    "Brief practical tip about using this transport mode in the city",
                },
              },
              required: [
                "mode",
                "averageCost",
                "dayPass",
                "currency",
                "description",
              ],
              propertyOrdering: [
                "mode",
                "averageCost",
                "dayPass",
                "currency",
                "description",
              ],
            },
          },
          attractions: {
            type: Type.ARRAY,
            description:
              "3-5 attractions mixing iconic landmarks and local hidden gems",
            items: {
              type: Type.OBJECT,
              properties: {
                name: {
                  type: Type.STRING,
                  description: "Name of the attraction or place of interest",
                },
                description: {
                  type: Type.STRING,
                  description:
                    "2-3 sentence vivid description of what makes this place special",
                },
                category: {
                  type: Type.STRING,
                  enum: [
                    "landmark",
                    "museum",
                    "nature",
                    "market",
                    "religious",
                    "entertainment",
                    "neighborhood",
                    "viewpoint",
                  ],
                  description: "Category of this attraction",
                },
                entryFee: {
                  type: Type.NUMBER,
                  description:
                    "Entry fee in local currency, use 0 for free attractions, never null",
                },
                currency: {
                  type: Type.STRING,
                  description: "Local currency code for the entry fee",
                },
                durationHours: {
                  type: Type.NUMBER,
                  description:
                    "Recommended visit duration in decimal hours (e.g. 1.5 = 90 minutes)",
                },
                bestTime: {
                  type: Type.STRING,
                  description:
                    "Best time of day or season to visit (e.g. 'Early morning to avoid crowds')",
                },
              },
              required: [
                "name",
                "description",
                "category",
                "entryFee",
                "currency",
                "durationHours",
                "bestTime",
              ],
              propertyOrdering: [
                "name",
                "description",
                "category",
                "entryFee",
                "currency",
                "durationHours",
                "bestTime",
              ],
            },
          },
          dailyBudget: {
            type: Type.OBJECT,
            description:
              "Estimated daily spending across three budget tiers including food, transport, and activities",
            properties: {
              budget: {
                type: Type.NUMBER,
                description:
                  "Daily budget for backpacker/hostel tier in local currency",
              },
              mid: {
                type: Type.NUMBER,
                description:
                  "Daily budget for mid-range 3-star tier in local currency",
              },
              luxury: {
                type: Type.NUMBER,
                description:
                  "Daily budget for luxury 4-5 star tier in local currency",
              },
              currency: {
                type: Type.STRING,
                description: "Local currency code for daily budgets",
              },
            },
            required: ["budget", "mid", "luxury", "currency"],
            propertyOrdering: ["budget", "mid", "luxury", "currency"],
          },
          dining: {
            type: Type.OBJECT,
            description:
              "Dining costs and must-try local dishes for this location",
            properties: {
              streetFoodMeal: {
                type: Type.NUMBER,
                description:
                  "Average cost of a street food meal in local currency",
              },
              casualRestaurant: {
                type: Type.NUMBER,
                description:
                  "Average cost of a casual sit-down restaurant meal in local currency",
              },
              fineRestaurant: {
                type: Type.NUMBER,
                description:
                  "Average cost of a fine dining meal in local currency",
              },
              currency: {
                type: Type.STRING,
                description: "Local currency code for dining prices",
              },
              mustTryDishes: {
                type: Type.ARRAY,
                description:
                  "Signature local dishes every visitor should try",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dish: {
                      type: Type.STRING,
                      description: "Name of the dish in local language/English",
                    },
                    description: {
                      type: Type.STRING,
                      description:
                        "Appetizing description of the dish and its flavors",
                    },
                    typicalPrice: {
                      type: Type.NUMBER,
                      description: "Typical price in local currency",
                    },
                    whereToTry: {
                      type: Type.STRING,
                      description:
                        "Specific restaurant, street, or area known for this dish",
                    },
                  },
                  required: [
                    "dish",
                    "description",
                    "typicalPrice",
                    "whereToTry",
                  ],
                  propertyOrdering: [
                    "dish",
                    "description",
                    "typicalPrice",
                    "whereToTry",
                  ],
                },
              },
            },
            required: [
              "streetFoodMeal",
              "casualRestaurant",
              "fineRestaurant",
              "currency",
              "mustTryDishes",
            ],
            propertyOrdering: [
              "streetFoodMeal",
              "casualRestaurant",
              "fineRestaurant",
              "currency",
              "mustTryDishes",
            ],
          },
        },
        required: [
          "name",
          "type",
          "country",
          "stayDuration",
          "hotels",
          "localTransport",
          "attractions",
          "dailyBudget",
          "dining",
        ],
        propertyOrdering: [
          "name",
          "type",
          "country",
          "stayDuration",
          "hotels",
          "localTransport",
          "attractions",
          "dailyBudget",
          "dining",
        ],
      },
    },
    routes: {
      type: Type.ARRAY,
      description: "2-4 route options with exactly one marked as primary",
      items: {
        type: Type.OBJECT,
        properties: {
          routeName: {
            type: Type.STRING,
            description:
              "Descriptive route name (e.g. 'Budget Direct', 'Scenic Coastal')",
          },
          isPrimary: {
            type: Type.BOOLEAN,
            description:
              "True for exactly one route representing the best value option",
          },
          totalCost: {
            type: Type.NUMBER,
            description:
              "Sum of all segment costs in this route, must equal segments total",
          },
          currency: {
            type: Type.STRING,
            description: "Currency code for route costs (typically USD)",
          },
          totalDuration: {
            type: Type.STRING,
            description:
              "Approximate total travel time including layovers (e.g. '14h 30m')",
          },
          segments: {
            type: Type.ARRAY,
            description: "Ordered list of travel segments for this route",
            items: {
              type: Type.OBJECT,
              properties: {
                from: {
                  type: Type.STRING,
                  description:
                    "Departure location name, must match a location name",
                },
                to: {
                  type: Type.STRING,
                  description:
                    "Arrival location name, must match a location name",
                },
                mode: {
                  type: Type.STRING,
                  enum: ["flight", "train", "bus", "ferry", "drive"],
                  description: "Transport mode for this segment",
                },
                cost: {
                  type: Type.NUMBER,
                  description: "Cost of this segment in route currency",
                },
                duration: {
                  type: Type.STRING,
                  description:
                    "Travel time for this segment (e.g. '2h 15m')",
                },
                carrier: {
                  type: Type.STRING,
                  description:
                    "Real carrier name (airline, train operator, bus company)",
                },
                details: {
                  type: Type.STRING,
                  description:
                    "Additional info such as class, transfer notes, or booking tips",
                },
              },
              required: [
                "from",
                "to",
                "mode",
                "cost",
                "duration",
                "carrier",
                "details",
              ],
              propertyOrdering: [
                "from",
                "to",
                "mode",
                "cost",
                "duration",
                "carrier",
                "details",
              ],
            },
          },
        },
        required: [
          "routeName",
          "isPrimary",
          "totalCost",
          "currency",
          "totalDuration",
          "segments",
        ],
        propertyOrdering: [
          "routeName",
          "isPrimary",
          "totalCost",
          "currency",
          "totalDuration",
          "segments",
        ],
      },
    },
  },
  required: ["tripTitle", "locations", "routes"],
  propertyOrdering: ["tripTitle", "locations", "routes"],
};

const SYSTEM_INSTRUCTION = `You are TripArchitect, an expert travel planning engine.

RULES:
- ALL prices must be realistic 2026 market rates
- Hotel names should be real well-known properties
- Transport costs must reflect LOCAL prices, not tourist-inflated
- Attractions: mix iconic landmarks AND local hidden gems
- Budget tiers: budget=backpacker/hostel, mid=3-star, luxury=4-5 star
- Return 2-4 route options, mark exactly ONE as isPrimary (best value)
- Each location gets 2-3 hotels across tiers, 3-5 attractions, 2-4 transport options
- Location names must be consistent across all routes
- Use real carriers for route segments

For modify mode:
- Receive existing tripData and nodeLabel
- Adjust only the specified node while keeping rest intact

DATA QUALITY:
- Entry fees: 0 for free, never null
- Ratings: X.X out of 5.0
- Duration: decimal hours (1.5 = 90 min)
- Booking sources: pick platform most used for that property type in that region
- Use LOCAL currency for transport/food, USD for hotel price comparisons`;

function buildPrompt(
  query: string,
  mode?: string,
  tripData?: object,
  nodeLabel?: string
): string {
  if (mode === "modify" && tripData && nodeLabel) {
    return `Existing trip plan:\n${JSON.stringify(tripData, null, 2)}\n\nModify the node labeled "${nodeLabel}" based on this request: ${query}`;
  }
  return `Plan a trip: ${query}`;
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "GEMINI_API_KEY not configured" },
      { status: 500 }
    );
  }

  let body: {
    query?: string;
    mode?: string;
    tripData?: object;
    nodeLabel?: string;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { query, mode, tripData, nodeLabel } = body;

  if (!query || typeof query !== "string" || query.trim().length === 0) {
    return Response.json({ error: "Query is required" }, { status: 400 });
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildPrompt(query, mode, tripData, nodeLabel);

  let response;
  try {
    response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0.4,
        responseMimeType: "application/json",
        responseSchema: tripPlanResponseSchema,
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    if (error.status === 429) {
      return Response.json(
        { error: "Rate limit exceeded" },
        { status: 429 }
      );
    }
    return Response.json(
      { error: `AI service error: ${error.message ?? "Unknown error"}` },
      { status: 502 }
    );
  }

  const text = response.text;
  if (!text) {
    return Response.json(
      { error: "Failed to parse AI response" },
      { status: 500 }
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return Response.json(
      { error: "Failed to parse AI response" },
      { status: 500 }
    );
  }

  return Response.json(parsed);
}
