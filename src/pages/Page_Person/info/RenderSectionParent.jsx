import { Divider, Box } from "@mui/material";
import { RenderPersonItem } from "./RenderPersonItem";
import ParentUnionBadge from "./ParentUnionBadge";

export const RenderSectionParent = ({ title, people, allPeople }) => {
  if (!people || people.length === 0) return null;

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        width: people.length > 1 ? "720px" : "400px",
        ml: "auto !important",
        mr: "auto !important",
        // Линии под родителями должны заканчиваться у края карточки,
        // а не уходить под неё (карточка полупрозрачная — сквозь неё
        // видно, как линия «наезжает» на блок).
        mb: 0,
      }}
    >
      {/* первый элемент */}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          minWidth: "320px",
        }}
      >
        <Divider
          orientation="vertical"
          sx={{
            height: "30px",
            "& .MuiDivider-wrapper": {
              padding: "0 8px",
            },
            "&::before, &::after": { borderLeftWidth: "2px" },
            textTransform: "uppercase",
            color: "text.disabled",
          }}
        >
          {people[0].gender === "male" ? "Отец" : "Мать"}
        </Divider>
        {<RenderPersonItem p={people[0]} link={true} />}

        <Divider
          orientation="vertical"
          sx={{
            height: "30px",
            borderRightWidth: "2px",
            "& .MuiDivider-wrapper": {
              padding: "0 8px",
            },
          }}
        ></Divider>
      </Box>

      {/* если есть второй — вставляем линию и второй элемент */}
      {people.length > 1 && (
        <>
          <Box sx={{
            width: 1,
            position: "relative"
          }}>
            <Box sx={{
              height: 30
            }}></Box>
            <Divider sx={{ borderBottomWidth: "2px" }}></Divider>
            <ParentUnionBadge
              father={people[0]}
              mother={people[1]}
              allPeople={allPeople}
            />
            <Box sx={{
              height: 30
            }}></Box>
          </Box>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              minWidth: "320px",
            }}
          >
            <Divider
              orientation="vertical"
              sx={{
                height: "30px",
                "& .MuiDivider-wrapper": {
                  padding: "0 8px",
                },
                "&::before, &::after": { borderLeftWidth: "2px" },
                textTransform: "uppercase",
                color: "text.disabled",
              }}
            >
              {people[1].gender === "male" ? "Отец" : "Мать"}
            </Divider>
            {<RenderPersonItem p={people[1]} link={true} />}

            <Divider
              orientation="vertical"
              sx={{ height: "30px", borderRightWidth: "2px" }}
            ></Divider>
          </Box>
        </>
      )}
    </Box>
  );
};
