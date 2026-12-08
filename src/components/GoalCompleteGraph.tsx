import {
  CircularProgressbarWithChildren,
  buildStyles,
} from "react-circular-progressbar";
import 'react-circular-progressbar/dist/styles.css';

interface GoalCompletionGraphProps {
  percent: number;
  trailColor: string; //remaining percentage bar
  className: string; //to change its size
  pathColor?: string; //percetage bar
  percentClassName?: string; //size of graph
}

const GoalCompleteGraph = ({percent, trailColor= "#DCBFDD", className="h-80 w-80", pathColor = "8E5A9B", percentClassName = "text-7xl"}: GoalCompletionGraphProps) => {
    return (
        <div className={className}>
            <CircularProgressbarWithChildren
                value={percent}
                strokeWidth={7}
                styles={buildStyles({
                    pathColor,
                    trailColor,
                    strokeLinecap: "round",
                })}
            >
                <span className={`${percentClassName} text-[#39263F]`}>
                    {percent}%
                </span>
                <span className="text-[#39263F]">
                    COMPLETE
                </span>
            </CircularProgressbarWithChildren>
        </div>
    );
};

export default GoalCompleteGraph;